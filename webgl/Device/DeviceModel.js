import {useEffect, useMemo, useRef, useState} from 'react';
import {useFrame, useLoader, useThree} from '@react-three/fiber';
import {useGLTF, useTexture} from '@react-three/drei';
import {
  Box3, BufferAttribute, Color, ImageBitmapLoader, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry,
  SRGBColorSpace, Texture, Vector3, WebGLRenderTarget,
} from 'three';
import {projects} from '@/data/projects';
import {getActiveProject, requestGlow} from '@/webgl/sceneStatus';
import {deviceConfig} from './deviceConfig';
import {studioFor} from './studio';
import {warmUp} from '@/webgl/Stage/compileQueue';
import {createTurnCurve} from './turnCurve';

const turnCurve = createTurnCurve(deviceConfig.turnKeyframes);
// logo aspect 2095x1317
const LOGO_ASPECT = 1317 / 2095;

// A copy of the screen geometry with fresh texture coordinates laid flat over its own outline,
// so a project picture fills the whole screen whatever UV layout the file came with.
// u and v are [axis, direction] in the mesh's own space, see deviceConfig.
function flatScreenGeometry(geometry, {u, v}) {
  const flat = geometry.clone();
  flat.computeBoundingBox();
  const {min, max} = flat.boundingBox;
  const position = flat.attributes.position;
  const along = ([axis, direction], i) => {
    const t = (position.getComponent(i, 'xyz'.indexOf(axis)) - min[axis]) / (max[axis] - min[axis]);
    return direction > 0 ? t : 1 - t;
  };
  const uv = new Float32Array(position.count * 2);
  for(let i = 0; i < position.count; i++) {
    uv[i * 2] = along(u, i);
    uv[i * 2 + 1] = along(v, i);
  }
  flat.setAttribute('uv', new BufferAttribute(uv, 2));
  return flat;
}

// Project pictures are decoded off the main thread (createImageBitmap) instead of as an <img> at upload time.
// An ImageBitmap ignores WebGL's flip on upload, so it is flipped while decoding and the texture does not flip it again
function flipWhileDecoding(loader) {
  loader.setOptions({imageOrientation: 'flipY'});
}

function screenTexture(bitmap) {
  const texture = new Texture(bitmap);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// The device on the projects page: shows the active project on its screen and turns a full circle
// to the next one, swapping the picture while its back with the logo faces the camera.
export default function DeviceModel({device}) {
  const {scene} = useGLTF(device.file);
  // only the picture shown first holds the device back; the others follow one by one once it is up,
  // nearest projects first, so the next turn usually finds its picture ready
  const [initial] = useState(getActiveProject);
  const urls = useMemo(() => projects.map((project) => project[device.screenField]), [device.screenField]);
  const firstBitmap = useLoader(ImageBitmapLoader, urls[initial], flipWhileDecoding);
  // pictures by project index, filled as they arrive
  const screens = useRef([]);
  const loadedLogo = useTexture('/textures/dd-logo.png');
  const pose = useRef();
  const spin = useRef();
  const model = useRef();
  const swayTime = useRef(0);
  // the project on the screen right now, and the turn in progress (null while standing still)
  const shown = useRef(getActiveProject());
  const turn = useRef(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const world = useThree((state) => state.scene);
  // the device stays hidden until its shaders are compiled, see below
  const [ready, setReady] = useState(false);

  const studio = useMemo(() => studioFor(gl), [gl]);

  // the bitmap is shared with the loader cache, so the texture is an own one around it
  const first = useMemo(() => screenTexture(firstBitmap), [firstBitmap]);

  useEffect(() => {
    const list = [];
    list[initial] = first;
    screens.current = list;
    const loader = new ImageBitmapLoader();
    flipWhileDecoding(loader);
    const order = urls.map((_, i) => i).filter((i) => i !== initial)
      .sort((a, b) => Math.abs(a - initial) - Math.abs(b - initial));
    let cancelled = false;
    (async () => {
      for(const i of order) {
        const bitmap = await loader.loadAsync(urls[i]).catch(() => null);
        if(cancelled) {
          bitmap?.close();
          return;
        }
        if(!bitmap) continue;
        const texture = screenTexture(bitmap);
        list[i] = texture;
        // moved to the graphics card in an idle moment, not in the middle of the turn that first shows it
        warmUp(() => {
          if(!cancelled) gl.initTexture(texture);
        });
      }
    })();
    return () => {
      cancelled = true;
      list.forEach((texture) => {
        if(texture === first) return;
        texture.dispose();
        texture.image.close();
      });
    };
  }, [first, initial, urls, gl]);

  const logo = useMemo(() => {
    const texture = loadedLogo.clone();
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [loadedLogo]);

  const {object, scale, center} = useMemo(() => {
    const clone = scene.clone(true);

    // body finish: the materials from the file are shared with the cache, so each one is replaced by an own copy
    const {color, metalness, roughness, reflection} = {...deviceConfig.body, ...device.body};
    const copies = new Map();
    clone.traverse((child) => {
      if(!child.isMesh || !device.bodyMaterials.includes(child.material.name)) return;
      if(!copies.has(child.material)) {
        const material = child.material.clone();
        material.color.set(color);
        material.metalness = metalness;
        material.roughness = roughness;
        material.envMap = studio;
        material.envMapIntensity = reflection;
        copies.set(child.material, material);
      }
      child.material = copies.get(child.material);
    });

    // the screen material gives way to the project picture;
    // kept in userData so the frame loop can swap the picture through the ref.
    // It starts on the project the slider already shows, e.g. when coming back to the page
    const screenMaterial = new MeshBasicMaterial({map: first, toneMapped: false});
    const screen = clone.getObjectByName(device.screen.mesh);
    screen.geometry = flatScreenGeometry(screen.geometry, device.screen);
    screen.material = screenMaterial;
    clone.userData.screenMaterial = screenMaterial;

    // the logo is a separate thin plane over the back, so the body material stays untouched
    const {besideMesh, position, width} = device.logo;
    const logoMesh = new Mesh(
      new PlaneGeometry(width, width * LOGO_ASPECT),
      new MeshBasicMaterial({
        map: logo,
        // white pushed above 1: the color stays white, and Bloom (threshold 1) makes it glow
        color: new Color(1, 1, 1).multiplyScalar(deviceConfig.logoGlow),
        toneMapped: false,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    logoMesh.position.set(...position);
    // the plane faces +Z by default, the back faces -Z
    logoMesh.rotation.y = Math.PI;
    (besideMesh ? clone.getObjectByName(besideMesh).parent : clone).add(logoMesh);

    // fit the model to a known size and center it, whatever units the file uses
    const box = new Box3().setFromObject(clone);
    const size = box.getSize(new Vector3());
    return {object: clone, scale: device.fit.size / size[device.fit.axis], center: box.getCenter(new Vector3())};
  }, [scene, logo, first, device, studio]);

  // Compiling the shaders on the first frame the device is drawn blocks the page for a moment.
  // Here they compile in parallel in the background (KHR_parallel_shader_compile where the browser has it)
  // while the device is still hidden, and it shows up once they are done.
  // The scene is drawn into the effect composer's buffer, not straight to the screen, and the shader depends on that,
  // so the compile runs with a render target bound too, or the shader would be built again on the first frame
  useEffect(() => {
    let alive = true;
    const target = new WebGLRenderTarget(1, 1);
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(target);
    const compiled = gl.compileAsync(object, camera, world);
    gl.setRenderTarget(previous);
    target.dispose();
    // its textures (the model's own, the first picture, the logo) go to the graphics card ahead too, in an idle moment
    // of their own, or the first frame with the device would upload them on top of everything else it does
    const textures = new Set();
    object.traverse((child) => {
      if(!child.isMesh) return;
      Object.values(child.material).forEach((value) => value?.isTexture && textures.add(value));
    });
    const uploaded = new Promise((resolve) => warmUp(() => {
      if(alive) textures.forEach((texture) => gl.initTexture(texture));
      resolve();
    }, {early: true}));
    Promise.all([compiled, uploaded]).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [gl, object, camera, world]);

  useFrame((_, delta) => {
    // the logo and the laptop's lit key labels are drawn above 1, so Bloom runs while the device shows
    if(ready) requestGlow();
    // a light left-right sway around the resting angle; it never stops, so a turn just rides on top of it
    swayTime.current += delta;
    const {swayAngle, swaySpeed} = deviceConfig;
    pose.current.rotation.y = device.yaw + Math.sin(swayTime.current * swaySpeed) * swayAngle;

    // a picture that was still loading when its turn passed 180° appears as soon as it arrives
    const material = model.current.userData.screenMaterial;
    const wanted = screens.current[shown.current];
    if(wanted && material.map !== wanted) material.map = wanted;

    // a new project chosen while standing still starts one full turn toward it
    const target = getActiveProject();
    if(!turn.current && target !== shown.current) {
      turn.current = {to: target, direction: Math.sign(target - shown.current), elapsed: 0, swapped: false};
    }
    if(!turn.current) return;

    const current = turn.current;
    current.elapsed = Math.min(current.elapsed + delta, turnCurve.duration);
    const degrees = turnCurve.angleAt(current.elapsed);
    spin.current.rotation.y = current.direction * MathUtils.degToRad(degrees);

    // at 180° the back faces the camera and the screen is hidden, so the picture changes unseen
    if(!current.swapped && degrees >= 180) {
      current.swapped = true;
      shown.current = current.to;
    }

    if(current.elapsed === turnCurve.duration) {
      spin.current.rotation.y = 0;
      turn.current = null;
    }
  });

  return (
    // the resting turn goes around the world's vertical axis and the tilt inside it,
    // so the device leans toward the camera without rolling sideways
    <group ref={pose} visible={ready} rotation={[0, device.yaw, 0]} position={device.position}>
      <group rotation={[device.tilt, 0, 0]}>
        {/* the turn spins inside the resting pose and always comes back to it */}
        <group ref={spin} scale={scale}>
          <primitive ref={model} object={object} position={[-center.x, -center.y, -center.z]}/>
        </group>
      </group>
    </group>
  );
}
