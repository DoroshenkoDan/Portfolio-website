// The about section's head drawn with the site's symbols. The head is rendered small, two by two pixels per
// symbol cell, into a texture that holds the light on it and the tone of its own color. This shader turns each cell
// into a symbol: more light gives a denser symbol, light and tone together give its shade, and cells with no head
// stay see-through.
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
  // black in shadow, black in light, white in shadow, white in light
  uniform vec4 uShades;
  uniform float uRelief;
  uniform float uFade;
  uniform float uTime;
  varying vec2 vUv;
  ${glyphShapes}

  float headHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // light and tone of a cell: its center is the corner its four pixels share, so one read gives their average;
  // empty pixels on the outline are zero, dividing by the coverage takes them out of it
  vec3 readCell(vec2 cell) {
    vec4 texel = texture2D(uMap, (cell + 0.5) / uGrid);
    return texel.a > 0.0 ? vec3(texel.rg / texel.a, texel.a) : vec3(0.0);
  }

  void main() {
    vec2 grid = vUv * uGrid;
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;
    vec3 here = readCell(cell);
    if (here.z < 0.5) discard;

    // folds and features stand out more when a cell is pushed away from the average of the cells around it
    vec3 around = vec3(0.0);
    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) {
        vec3 near = readCell(cell + vec2(x, y));
        around += vec3(near.xy, 1.0) * step(0.5, near.z);
      }
    }
    float light = here.x + (here.x - around.x / around.z) * uRelief;
    float tone = smoothstep(0.08, 0.85, here.y);
    // white parts keep dense symbols even in shadow, black ones stay sparser
    light = clamp(light * 0.78 + 0.25 * tone, 0.0, 0.999);
    float shade = mix(mix(uShades.x, uShades.y, light), mix(uShades.z, uShades.w, light), tone);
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
    gl_FragColor = vec4(uColor * shade, alpha);
  }
`;
