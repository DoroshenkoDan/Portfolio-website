// The avatar dissolving into the site's symbols as the page scrolls down, and gathering back on the way up.
// One value drives everything, uDissolve: 0 is the whole figure, 1 is only the cloud of symbols.
// Every point of the figure has its own moment to go (dissolveThreshold): from the head down, with a ragged,
// noisy edge. At that moment the surface there is cut away, and a symbol starts from the same spot and flies off.
import {glyphShapes} from './glyphs';

// how long one symbol takes to fly out, as a share of the whole dissolve
export const DISSOLVE_SPREAD = 0.35;

const thresholdChunk = /* glsl */ `
  uniform float uDissolve;
  uniform vec2 uDissolveBounds;

  float dissolveHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float dissolveNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(dissolveHash(i), dissolveHash(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(dissolveHash(i + vec3(0.0, 1.0, 0.0)), dissolveHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(dissolveHash(i + vec3(0.0, 0.0, 1.0)), dissolveHash(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(dissolveHash(i + vec3(0.0, 1.0, 1.0)), dissolveHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  // 0 for the first parts to go, 1 for the last; p is in the model's own space, bounds are its lowest and highest y
  float dissolveThreshold(vec3 p) {
    float fromTop = 1.0 - clamp((p.y - uDissolveBounds.x) / (uDissolveBounds.y - uDissolveBounds.x), 0.0, 1.0);
    return fromTop * 0.75 + dissolveNoise(p * 9.0) * 0.25;
  }

  // the dissolve stretched so that the last symbol has finished flying exactly at uDissolve = 1
  float dissolveFront() {
    return uDissolve * (1.0 + ${DISSOLVE_SPREAD.toFixed(2)});
  }
`;

// Cuts the surface of a material away where the dissolve has passed, with a thin bright edge along the cut.
// toRoot moves this part's vertices into the model root's space, the space the symbols use too.
// Chains after any shader changes the material already has (the UV lamp).
export function applyDissolve(material, uniforms, toRoot) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous?.call(material, shader, renderer);
    shader.uniforms.uDissolve = uniforms.uDissolve;
    shader.uniforms.uDissolveBounds = uniforms.uDissolveBounds;
    shader.uniforms.uDissolveEdge = uniforms.uDissolveEdge;
    shader.uniforms.uDissolveToRoot = {value: toRoot};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform mat4 uDissolveToRoot;
        varying vec3 vDissolvePosition;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDissolvePosition = (uDissolveToRoot * vec4(position, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vDissolvePosition;
        uniform vec3 uDissolveEdge;
        ${thresholdChunk}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float dissolveLeft = dissolveThreshold(vDissolvePosition) - dissolveFront();
        if (dissolveLeft < 0.0) discard;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        // a thin line just before the cut glows, so the edge reads as burning into symbols
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uDissolveEdge, (1.0 - smoothstep(0.0, 0.02, dissolveLeft)) * step(0.001, uDissolve));`);
  };
}

// The symbols: one point per sampled spot of the figure, in the model's own space, so they turn with it.
// Each waits on the surface (invisible) until the dissolve reaches its spot, then flies out along its own
// direction, drifts up and swirls around the figure, flickering between symbols like the background field.
export const dissolvePointsVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uDistance;
  uniform float uRise;
  // 0..1 while the background floods: the cloud spreads out over the screen and fades into the field
  uniform float uFlood;
  attribute vec3 aDirection;
  attribute float aSeed;
  varying float vAlpha;
  varying float vGlyph;
  ${thresholdChunk}

  void main() {
    float flight = clamp((dissolveFront() - dissolveThreshold(position)) / ${DISSOLVE_SPREAD.toFixed(2)}, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - flight, 3.0);
    // every symbol flies its own distance, so the cloud thins out toward its edges instead of keeping
    // the figure's outline as a dense block
    float reach = mix(0.4, 2.2, fract(aSeed * 13.7));
    // while the background floods, the symbols keep spreading, each at its own pace, from the very start
    float spread = uFlood * mix(1.0, 4.0, fract(aSeed * 5.3));
    vec3 moved = position + aDirection * (uDistance * reach * eased + spread) + vec3(0.0, uRise * eased, 0.0);
    float swirl = eased * (aSeed - 0.5) * 1.6;
    moved.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * moved.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(moved, 1.0);
    float released = step(0.0001, flight);
    gl_PointSize = uSize * uPixelRatio * mix(0.7, 1.2, eased) * released;
    // and each one fades at its own moment of the flood, melting into the thickening field one by one
    float fadeAt = fract(aSeed * 3.1) * 0.7;
    float fade = 1.0 - smoothstep(fadeAt, fadeAt + 0.3, uFlood);
    vAlpha = released * mix(1.0, 0.55, eased) * fade;
    // every symbol changes now and then in its own rhythm
    float tick = floor(uTime * mix(0.6, 2.4, aSeed) + aSeed * 10.0);
    vGlyph = floor(fract(aSeed * 7.13 + tick * 0.618) * 8.0);
  }
`;

export const dissolvePointsFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vGlyph;
  ${glyphShapes}

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    p.y = -p.y;
    float stroke = 1.0 - smoothstep(0.05, 0.1, glyphDistance(int(vGlyph), p));
    float alpha = stroke * vAlpha;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;
