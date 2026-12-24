import {useEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {useFBO} from '@react-three/drei';
import {Color, LinearFilter, ShaderMaterial, UnsignedByteType, Vector2} from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import useMediaQuery from '@/hooks/useMediaQuery';
import {
  backgroundFragment, backgroundPatchesFragment, backgroundPatchesStep, backgroundPatchesVertex, backgroundVertex,
} from '@/webgl/shaders/background';
import {uiScale} from '@/lib/uiScale';
import {getTransition} from '@/webgl/sceneStatus';
import {backgroundConfig} from './backgroundConfig';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';
// far outside the screen, so no symbol is near it and the dense area around the cursor never shows
const NO_POINTER = -100;

// sizes in the config are for the design screen; the page scale shrinks or grows them with the window
function applyScale(uniforms, k) {
  uniforms.uCellSize.value = backgroundConfig.cellSize * k;
  uniforms.uCursorRadius.value = backgroundConfig.cursorRadius * k;
  uniforms.uDotSpacing.value = backgroundConfig.dotSpacing * k;
  uniforms.uDotRadius.value = backgroundConfig.dotRadius * k;
}

// full-screen plane behind everything: a field of symbols that reacts to the cursor.
// With overlay, a second copy drawn over the whole scene that shows only the flooded cells, so a flood between pages
// covers the 3D objects too; it is drawn only while a flood is on screen.
export default function BackgroundPlane({overlay = false}) {
  const ref = useRef();
  // phones have no cursor: a tap would only leave the dense area stuck where the finger was
  const mobile = useMediaQuery(MOBILE_QUERY);
  // the page scale (see app/styles/_units.scss), read again only when the canvas size changes
  const scale = useRef({width: 0, height: 0, value: 1});
  // the patch grid: a texel every backgroundPatchesStep screen pixels, one more than fits so the last pixels still
  // have a neighbour to blend with (see shaders/background.js). 8-bit is enough: the patches only shift the faint
  // symbols by a fifth of their brightness
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const patchSize = [Math.ceil(width / backgroundPatchesStep) + 1, Math.ceil(height / backgroundPatchesStep) + 1];
  const patches = useFBO(patchSize[0], patchSize[1], {
    type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
  });
  // the pass that fills it, built outside React's render and driven every frame through the ref
  const patchPass = useRef(null);

  useEffect(() => {
    const pass = new FullScreenQuad(new ShaderMaterial({
      uniforms: {
        uTime: {value: 0},
        uCellSize: {value: backgroundConfig.cellSize},
        uFlowSpeed: {value: backgroundConfig.flowSpeed},
        uStep: {value: backgroundPatchesStep},
      },
      vertexShader: backgroundPatchesVertex,
      fragmentShader: backgroundPatchesFragment,
      depthTest: false,
      depthWrite: false,
    }));
    patchPass.current = pass;
    return () => {
      pass.material.dispose();
      pass.dispose();
      patchPass.current = null;
    };
  }, []);

  const uniforms = useMemo(() => ({
    uTime: {value: 0},
    uResolution: {value: new Vector2(1, 1)},
    // starts in the center of the screen, until the cursor moves
    uPointer: {value: new Vector2(0.5, 0.5)},
    uFall: {value: new Vector2()},
    uPixelRatio: {value: 1},
    uDotSpacing: {value: backgroundConfig.dotSpacing},
    uDotRadius: {value: backgroundConfig.dotRadius},
    uDotGlow: {value: backgroundConfig.dotGlow},
    uBaseColor: {value: new Color(backgroundConfig.baseColor)},
    uGlyphColor: {value: new Color(backgroundConfig.glyphColor)},
    uCellSize: {value: backgroundConfig.cellSize},
    uDensity: {value: backgroundConfig.density},
    uGlow: {value: backgroundConfig.glow},
    uPatchStrength: {value: backgroundConfig.patchStrength},
    uCursorRadius: {value: backgroundConfig.cursorRadius},
    uFlowSpeed: {value: backgroundConfig.flowSpeed},
    uFlickerSpeed: {value: backgroundConfig.flickerSpeed},
    uScrambleSpeed: {value: backgroundConfig.scrambleSpeed},
    // the symbol flood between pages
    uFlood: {value: 0},
    uReveal: {value: 0},
    uOverlay: {value: overlay ? 1 : 0},
    uPatches: {value: null},
    uPatchStep: {value: backgroundPatchesStep},
    uPatchSize: {value: new Vector2(1, 1)},
  }), [overlay]);

  useFrame(({gl, pointer, size, viewport}, delta) => {
    if(!patchPass.current) return;
    const {uTime, uResolution, uPointer, uFall, uPixelRatio, uFlood, uReveal, uPatches, uPatchSize, uCellSize} = ref.current.material.uniforms;
    const {flood, reveal} = getTransition();
    uFlood.value = flood;
    uReveal.value = reveal;
    if(overlay) {
      ref.current.visible = flood > 0 && reveal < 1;
      if(!ref.current.visible) return;
    }
    const {fallX, fallY} = backgroundConfig;
    if(size.width !== scale.current.width || size.height !== scale.current.height) {
      scale.current = {width: size.width, height: size.height, value: uiScale()};
      applyScale(ref.current.material.uniforms, scale.current.value);
    }
    const k = scale.current.value;
    uTime.value += delta;
    uResolution.value.set(size.width, size.height);
    uPixelRatio.value = viewport.dpr;
    uFall.value.x += fallX * k * delta;
    uFall.value.y += fallY * k * delta;
    // pointer is -1..1, the shader works in 0..1
    if(mobile) uPointer.value.set(NO_POINTER, NO_POINTER);
    else uPointer.value.set(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5);

    // the patches for this frame, at the same time and cell size the field draws with
    const pass = patchPass.current.material.uniforms;
    pass.uTime.value = uTime.value;
    pass.uCellSize.value = uCellSize.value;
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(patches);
    patchPass.current.render(gl);
    gl.setRenderTarget(previous);
    uPatches.value = patches.texture;
    uPatchSize.value.set(patchSize[0], patchSize[1]);
  });

  return (
    // the shader places the plane in screen space, so the camera and culling don't apply
    <mesh ref={ref} frustumCulled={false} renderOrder={overlay ? 1000 : -1}>
      <planeGeometry args={[2, 2]}/>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={backgroundVertex}
        fragmentShader={backgroundFragment}
        depthTest={false}
        depthWrite={false}
        transparent={overlay}
      />
    </mesh>
  );
}
