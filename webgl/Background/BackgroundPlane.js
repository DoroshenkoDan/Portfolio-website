import {useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color, Vector2} from 'three';
import useMediaQuery from '@/hooks/useMediaQuery';
import {backgroundFragment, backgroundVertex} from '@/webgl/shaders/background';
import {uiScale} from '@/lib/uiScale';
import {getPageTransition, getTransition} from '@/webgl/sceneStatus';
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
    // the symbol flood between pages and between the home story and the about section
    uFlood: {value: 0},
    uReveal: {value: 0},
    uOverlay: {value: overlay ? 1 : 0},
  }), [overlay]);

  useFrame(({pointer, size, viewport}, delta) => {
    const {uTime, uResolution, uPointer, uFall, uPixelRatio, uFlood, uReveal} = ref.current.material.uniforms;
    const page = getPageTransition();
    const {flood, reveal} = page.active ? page : getTransition();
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
