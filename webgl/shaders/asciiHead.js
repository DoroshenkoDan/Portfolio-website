// The about section's head drawn with the site's symbols. The head is rendered small, one pixel per symbol cell,
// into a texture; this shader turns each pixel into a symbol: brighter shading gives a denser symbol, and cells
// with no head stay see-through.
import {glyphShapes} from './glyphs';

export const asciiHeadVertex = /* glsl */ `
  // center and half size of the square on screen, in clip space
  uniform vec4 uRect;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(uRect.xy + position.xy * uRect.zw, 0.0, 1.0);
  }
`;

export const asciiHeadFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uGrid;
  uniform vec3 uColor;
  uniform float uFade;
  uniform float uTime;
  varying vec2 vUv;
  ${glyphShapes}

  float headHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 grid = vUv * uGrid;
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;
    vec4 texel = texture2D(uMap, (cell + 0.5) / uGrid);
    if (texel.a < 0.5) discard;

    float light = clamp(dot(texel.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 0.999);
    // the symbols from sparse to dense: . : / + = x * #
    int level = int(light * 8.0);
    int id = level;
    if (level == 2) id = 3;
    else if (level == 3) id = 2;
    else if (level == 4) id = 5;
    else if (level == 5) id = 4;
    // now and then a cell flickers to a neighbouring symbol, so the head looks alive
    float tick = floor(uTime * mix(0.5, 2.0, headHash(cell + 3.1)) + headHash(cell + 7.7) * 10.0);
    if (headHash(cell + tick) > 0.93) id = int(headHash(cell + tick + 1.3) * 8.0);

    float aa = fwidth(grid.x);
    float stroke = 1.0 - smoothstep(0.045 - aa, 0.045 + aa, glyphDistance(id, local));
    float alpha = stroke * uFade;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor * mix(0.5, 1.0, light), alpha);
  }
`;
