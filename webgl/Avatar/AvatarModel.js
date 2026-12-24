import {useEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {Bvh, useGLTF, useTexture} from '@react-three/drei';
import {DataTexture, Mesh, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat, Scene, Vector2, Vector3} from 'three';
import useMediaQuery from '@/hooks/useMediaQuery';
import {applySoftHead} from '@/webgl/shaders/softHead';
import {applyUvLamp} from '@/webgl/shaders/uvLamp';
import {
  addFigure, getIntroReveal, getStoryProgress, getTransition, holdIntro, markPrintFound, releaseIntro, requestGlow, setLampOn,
} from '@/webgl/sceneStatus';
import {compileInBackground, warmUp, whileShown} from '@/webgl/Stage/compileQueue';
import {avatarConfig} from './avatarConfig';
import {attachDissolve, matrixToRoot, updateDissolve} from './dissolve';
import {hitsPrint, printImages, prints} from './prints';
import useAvatarRotation from './useAvatarRotation';
import useSilhouette from './useSilhouette';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';
// the UV lamp hangs between the camera and the point under the cursor, at this distance
const LAMP_DISTANCE = 0.5;
const lampDir = new Vector3();
// three-mesh-bvh's CENTER split strategy, see the bounds tree below
const BVH_CENTER = 0;

// Phones get the figure without the UV lamp: there is no cursor to aim it, and skipping it
// leaves out the print textures, the lamp shader in every material and the raycast every frame.
export default function AvatarModel({shown = true, texture = true}) {
  const mobile = useMediaQuery(MOBILE_QUERY);
  return mobile ? <AvatarFigure shown={shown} texture={texture} mobile/> : <LampAvatar shown={shown} texture={texture}/>;
}

// the print pictures are loaded only where the lamp can reveal them
function LampAvatar({shown, texture}) {
  const images = useTexture(printImages);
  return <AvatarFigure shown={shown} texture={texture} images={images}/>;
}

function AvatarFigure({shown, texture, images = null, mobile = false}) {
  const {scene} = useGLTF('/models/Colored.glb');
  const lamp = images !== null;
  const ref = useRef();
  const spot = useRef();
  // the cursor stays over the hidden figure on other pages, so the lamp waits for the figure to show again
  const hovered = useRef(false);
  const lampOn = useRef(false);
  const fade = useRef('idle');
  const fadeEnd = useRef(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const world = useThree((state) => state.scene);

  useAvatarRotation(ref);

  useEffect(() => addFigure(), []);

  // UV lamp values shared by all parts of the model
  const uniforms = useMemo(() => (lamp ? {
    uLampPos: {value: new Vector3()},
    uLampRadius: {value: 0.15},
    uLampStrength: {value: 0},
    // time for the edge "breathing" and the lamp flicker
    uTime: {value: 0},
    // every print gets its place, its size and, for pictures, its texture
    ...Object.fromEntries(prints.flatMap((print, index) => [
      [`uPrint${index}Center`, {value: new Vector2(...print.center)}],
      [`uPrint${index}Size`, {value: new Vector2(...print.size)}],
      ...(print.type === 'image' ? [[`uPrint${index}Map`, {value: images[printImages.indexOf(print.image)]}]] : []),
    ])),
  } : null), [lamp, images]);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    // simplified material: only 3 lighting levels instead of smooth gradients,
    // so small bumps and "baked" texture stains are less noticeable
    const tones = new DataTexture(new Uint8Array([90, 170, 255]), 3, 1, RedFormat);
    tones.minFilter = NearestFilter;
    tones.magFilter = NearestFilter;
    tones.needsUpdate = true;
    clone.traverse((child)=>{
      if(!child.isMesh) return;
      // each part gets its own material because the shaders are injected into it
      child.material = new MeshToonMaterial({
        ...(texture ? {map: child.material.map} : {color: "#b4b4c0"}),
        gradientMap: tones,
      });
      if(uniforms) applyUvLamp(child.material, uniforms, prints);
      applySoftHead(child.material, matrixToRoot(child, clone), avatarConfig.softHead);
    });
    // so the lamp can be updated every frame through the ref
    clone.userData.uniforms = uniforms;
    // scrolling down crumbles the figure into symbols (see dissolve.js); phones get fewer of them
    const {count} = avatarConfig.dissolve;
    attachDissolve(clone, mobile ? count.mobile : count.desktop);
    return clone;
  },[scene, texture, uniforms, mobile]);

  // the text columns step around the figure, so its outline on screen is shared every frame
  useSilhouette(model);

  // The figure's shaders compile ahead, under the intro (see webgl/Stage/compileQueue.js), and the intro waits for
  // them before it hands the page over (holdIntro), so the figure doesn't appear with a stall.
  // The fade-in draws every part see-through, a second shader, and then solid again; a material holds one shader
  // at a time and the other is freed once nothing uses it, so stand-in copies keep both alive until the fade is over.
  // See-through, the parts behind the face (the inside of the hood, its seams) would show through it; a depth-only
  // copy of every part is drawn first, so only the nearest surface blends with what is behind the figure. It writes
  // no color and sits a hair further back, so the surface itself still passes over it
  useEffect(() => {
    const fading = 'intro' in document.documentElement.dataset;
    let standIns = null;
    let endFade = null;
    if(fading) {
      holdIntro('avatar');
      standIns = new Scene();
      model.traverse((child) => {
        if(!child.isMesh) return;
        for(const transparent of [false, true]) {
          const copy = child.material.clone();
          // the injected shader code isn't part of what clone() copies
          copy.onBeforeCompile = child.material.onBeforeCompile;
          copy.customProgramCacheKey = child.material.customProgramCacheKey;
          copy.transparent = transparent;
          standIns.add(new Mesh(child.geometry, copy));
        }
      });
      const depthOnly = new MeshBasicMaterial({colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
      const covers = [];
      model.traverse((child) => {
        if(!child.isMesh) return;
        const cover = new Mesh(child.geometry, depthOnly);
        cover.userData.fadeCover = true;
        // the cursor and the lamp aim at the figure itself
        cover.raycast = () => {};
        covers.push([child, cover]);
      });
      covers.forEach(([part, cover]) => part.add(cover));
      endFade = () => {
        standIns.traverse((child) => child.isMesh && child.material.dispose());
        covers.forEach(([part, cover]) => part.remove(cover));
        depthOnly.dispose();
      };
      fadeEnd.current = endFade;
    }
    let alive = true;
    warmUp(async () => {
      if(!alive) return;
      try {
        await whileShown(model, () => Promise.all([
          compileInBackground(gl, model, camera, world),
          standIns && compileInBackground(gl, standIns, camera, world),
        ]));
      } finally {
        releaseIntro('avatar');
      }
    }, {early: true});
    return () => {
      alive = false;
      releaseIntro('avatar');
      if(fadeEnd.current === endFade) {
        endFade?.();
        fadeEnd.current = null;
      }
    };
  }, [model, gl, camera, world]);


useFrame(({viewport}, delta) => {
  const {flood, reveal} = getTransition();
  // the figure comes back with the clearing, the same way it left with the filling
  const spread = flood >= 1 ? 1 - reveal : flood;
  updateDissolve(ref.current.userData.dissolve, getStoryProgress(), spread, delta, viewport.dpr);

  // the intro's hand-over: the figure fades in with the page. Its materials are see-through only for that moment,
  // and go back to solid once it is done, so the rest of the time they draw as before
  const revealAt = getIntroReveal();
  if(revealAt && fade.current !== 'done') {
    const amount = Math.min(1, (performance.now() - revealAt) / avatarConfig.reveal.duration);
    const solid = amount >= 1;
    ref.current.traverse((child) => {
      if(!child.isMesh || child.userData.fadeCover) return;
      if(fade.current === 'idle' || solid) {
        child.material.transparent = !solid;
        child.material.needsUpdate = true;
      }
      child.material.opacity = amount;
    });
    fade.current = solid ? 'done' : 'running';
    if(solid && fadeEnd.current) {
      fadeEnd.current();
      fadeEnd.current = null;
    }
  }
  // off its own page, or once the symbols cover the screen, the figure isn't drawn at all
  ref.current.visible = shown && spread < 1;
  // the line along the cut is drawn above 1 (avatarConfig.dissolve.edge) from the first step of the dissolve
  if(ref.current.visible && ref.current.userData.dissolve.uniforms.uDissolve.value >= 0.001) requestGlow();
  const lit = lamp && shown && hovered.current;
  if(lit !== lampOn.current) {
    lampOn.current = lit;
    setLampOn(lit);
  }
});

useFrame(({raycaster, pointer, camera}, delta) => {
  if(!lamp) return;
  const {uLampStrength, uLampPos, uTime} = ref.current.userData.uniforms;
  uTime.value += delta;

  // the model turns under a still cursor, so the point under it is found every frame
  if(lampOn.current) {
    raycaster.setFromCamera(pointer, camera);
    const [hit] = raycaster.intersectObject(ref.current, true);
    if(hit) {
      // place the lamp in front of the surface, toward the camera, and aim it at the point
      lampDir.subVectors(camera.position, hit.point).normalize();
      spot.current.position.copy(hit.point).addScaledVector(lampDir, LAMP_DISTANCE);
      spot.current.target.position.copy(hit.point);
      spot.current.target.updateMatrixWorld();
      // for the shader (specks, print): the same point in model coordinates
      uLampPos.value.copy(hit.object.worldToLocal(hit.point));
      // a print counts as found once the beam lands on it
      prints.forEach((print) => {
        if(hitsPrint(print, uLampPos.value, hit.face.normal)) markPrintFound(print.id);
      });
    }
  }

  // fade the lamp on and off smoothly
  const target = lampOn.current ? 1 : 0;
  uLampStrength.value += (target - uLampStrength.value) * Math.min(1, delta * 8);
  spot.current.intensity = uLampStrength.value * 6;
  // the specks and the prints under the beam go above 1 while the lamp is on or still fading out
  if(ref.current.visible && uLampStrength.value > 0.001) requestGlow();
});

const figure = (
  <primitive
    ref={ref}
    object={model}
    position={mobile ? avatarConfig.position.mobile : avatarConfig.position.desktop}
    scale={mobile ? avatarConfig.scale.mobile : avatarConfig.scale.desktop}
    onPointerOver={lamp ? () => { hovered.current = true; } : undefined}
    onPointerOut={lamp ? () => { hovered.current = false; } : undefined}
  />
);

return (
  <>
    {/* the cursor is tested against the figure on every pointer move and, with the lamp on, every frame: a bounds
        tree (BVH) over each part turns a pass over all ~53k triangles into a few dozen box tests, with the same
        nearest hit. Phones have no lamp and no cursor, so they skip building it.
        The strategy is three-mesh-bvh's CENTER (0; the package comes with drei, it isn't a direct dependency):
        it builds about 8 times faster than the default SAH (~8 ms instead of ~60 ms here, once, on load),
        and a test against it still takes microseconds */}
    {lamp ? <Bvh firstHitOnly strategy={BVH_CENTER}>{figure}</Bvh> : figure}
    {/* UV lamp: a narrow cone with a very soft edge and no distance falloff */}
    {lamp && (
      <spotLight
        ref={spot}
        color="#7b3cff"
        intensity={0}
        angle={0.22}
        penumbra={1}
        decay={0}
      />
    )}
  </>
)

}
