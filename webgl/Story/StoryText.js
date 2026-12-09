import {useEffect, useMemo, useRef, useSyncExternalStore} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {Text} from '@react-three/drei';
import {MathUtils, MeshBasicMaterial} from 'three';
import {getSilhouette, getStoryText, subscribeStoryText} from '@/webgl/sceneStatus';

// The home page story on phones, drawn in the scene behind the avatar, so the figure covers the text exactly.
// The page still lays the text out (modules/home/HomeColumns.js, its own copy is hidden there) and moves it with
// the scroll; this draws the whole story as one block of text at the same place, on a plane behind the figure,
// so scrolling moves a single mesh. How bright each pixel is depends only on its height on the screen, so the
// fade at the screen edges and the dimming below the head are worked out in the shader.

// how far behind the figure the text stands, in scene units (the figure is about 1 tall and stands at 0)
const DEPTH = -0.45;
const FONT = '/fonts/FiraCode-VariableFont_wght.ttf';
// the same as the page's letter-spacing, in em
const LETTER_SPACING = 0.02;
// the text fades in over this share of the screen at the bottom and out over this share at the top
const FADE_IN = 0.18;
const FADE_OUT = 0.22;
// below the top of the head the text dims to this brightness, over this many pixels
const SHADE = 0.22;
const SHADE_RAMP = 90;
// a head position far below the screen: nothing is dimmed
const NO_HEAD = 1e6;
// while Safari's bars slide, it moves the page smoothly on its own but hands the scroll position to the page in
// uneven steps, so the text follows the page's position eased: this is how fast it catches up, and how far off
// (in pixels, a jump through the menu) it goes there at once
const SMOOTH_SPEED = 18;
const SMOOTH_SNAP = 400;

// the topmost pixel row of the figure on the canvas, or null without it
function figureTop(silhouette) {
  const {left, right, rows, height} = silhouette;
  for(let row = 0; row < rows; row += 1) {
    if(left[row] < right[row]) return row / rows * height;
  }
  return null;
}

const fadeChunk = /* glsl */ `
  uniform float uViewHeight;
  uniform float uCanvasHeight;
  uniform float uPixelRatio;
  uniform float uHead;

  // how bright the text is at this height, y in CSS pixels from the top of the canvas
  float storyLight(float y) {
    float fade = smoothstep(0.0, 1.0, (uViewHeight - y) / (uViewHeight * ${FADE_IN.toFixed(2)}))
      * smoothstep(0.0, 1.0, y / (uViewHeight * ${FADE_OUT.toFixed(2)}));
    float shade = 1.0 - smoothstep(0.0, 1.0, (y - uHead) / ${SHADE_RAMP.toFixed(1)}) * ${(1 - SHADE).toFixed(2)};
    return fade * shade;
  }
`;

// the story is on one page only, so a single set of values is shared by the shader and the frame loop
const uniforms = {
  uViewHeight: {value: 1},
  uCanvasHeight: {value: 1},
  uPixelRatio: {value: 1},
  uHead: {value: NO_HEAD},
};

const noText = () => null;

export default function StoryText() {
  const story = useSyncExternalStore(subscribeStoryText, getStoryText, noText);
  const {camera, size, viewport} = useThree();
  const plane = viewport.getCurrentViewport(camera, [0, 0, DEPTH]);
  // canvas pixels to scene units on the text's plane
  const scale = plane.height / size.height;
  const text = useRef(null);
  const smoothTop = useRef(null);

  // the text is see-through and writes no depth: the figure glitch takes everything with depth for the figure
  const material = useMemo(() => {
    const base = new MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false});
    base.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${fadeChunk}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          // gl_FragCoord counts device pixels from the bottom of the canvas
          gl_FragColor.a *= storyLight(uCanvasHeight - gl_FragCoord.y / uPixelRatio);`);
    };
    return base;
  }, []);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({gl}, delta) => {
    if(!story || !text.current) return;
    text.current.visible = story.visible;
    if(!story.visible) return;
    const eased = smoothTop.current;
    const far = eased === null || Math.abs(story.top - eased) > SMOOTH_SNAP;
    smoothTop.current = far ? story.top : MathUtils.damp(eased, story.top, SMOOTH_SPEED, delta);
    text.current.position.set((story.x / size.width - 0.5) * plane.width, (0.5 - smoothTop.current / size.height) * plane.height, DEPTH);
    const silhouette = getSilhouette();
    const head = silhouette ? figureTop(silhouette) : null;
    uniforms.uViewHeight.value = story.viewHeight;
    uniforms.uCanvasHeight.value = size.height;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uHead.value = head ?? NO_HEAD;
  });

  if(!story) return null;

  return (
    <Text
      ref={text}
      visible={false}
      font={FONT}
      material={material}
      color="#ffffff"
      fontSize={story.fontSize * scale}
      lineHeight={story.lineHeight / story.fontSize}
      letterSpacing={LETTER_SPACING}
      maxWidth={story.width * scale}
      textAlign="center"
      anchorX="center"
      anchorY="top"
    >
      {story.text}
    </Text>
  );
}
