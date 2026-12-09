// The contacts page icon drawn with the site's symbols. The icon is painted into a texture (white on transparent);
// the square is split into symbol cells, and each cell shows a symbol by how much of it the icon covers: dense ones
// inside, light ones along the edges, nothing outside. A new icon takes over cell by cell in random order (uMix),
// with a short scramble on each cell as it switches; a pulse runs out from the center as a ring of light.
import {glyphShapes} from './glyphs';

export const contactIconVertex = /* glsl */ `
  // center and half size of the square on screen, in clip space
  uniform vec4 uRect;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(uRect.xy + position.xy * uRect.zw, 0.0, 1.0);
  }
`;

export const contactIconFragment = /* glsl */ `
  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform float uMix;
  uniform float uGrid;
  uniform float uTime;
  uniform float uPulse;
  uniform float uPulseGlow;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${glyphShapes}

  float iconHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // how much of this cell the icon covers, from four samples inside it
  float cover(sampler2D map, vec2 cell) {
    vec2 size = vec2(1.0 / uGrid);
    vec2 base = cell * size;
    return 0.25 * (
      texture2D(map, base + size * vec2(0.3, 0.3)).a +
      texture2D(map, base + size * vec2(0.7, 0.3)).a +
      texture2D(map, base + size * vec2(0.3, 0.7)).a +
      texture2D(map, base + size * vec2(0.7, 0.7)).a
    );
  }

  void main() {
    vec2 grid = vUv * uGrid;
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;

    // every cell switches at its own moment; around that moment it shows random dense symbols, but only where the
    // old or the new icon is, so the empty square around them never lights up
    float switchAt = 0.05 + iconHash(cell + 4.1) * 0.85;
    float before = cover(uFrom, cell);
    float after = cover(uTo, cell);
    float coverage = uMix > switchAt ? after : before;
    bool scramble = abs(uMix - switchAt) < 0.05 && uMix < 1.0 && max(before, after) >= 0.12;
    if (coverage < 0.12 && !scramble) discard;

    float tick = floor(uTime * mix(0.6, 2.2, iconHash(cell + 2.7)) + iconHash(cell + 8.3) * 10.0);
    int id;
    if (scramble) id = 4 + int(iconHash(cell + floor(uTime * 20.0)) * 4.0);
    else if (coverage < 0.55) id = 2 + int(iconHash(cell + tick) * 2.0);
    else id = 4 + int(iconHash(cell + tick) * 4.0);

    float aa = fwidth(grid.x);
    float stroke = 1.0 - smoothstep(0.05 - aa, 0.05 + aa, glyphDistance(id, local));
    float light = mix(0.55, 1.0, coverage);
    if (scramble) light = 0.8;

    // the pulse: a ring of light running out from the center
    if (uPulse >= 0.0) {
      float r = length(vUv - 0.5) * 1.6;
      light += exp(-pow((r - uPulse) * 9.0, 2.0)) * uPulseGlow;
    }

    float alpha = stroke * min(light, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor * light, alpha);
  }
`;
