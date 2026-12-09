// Background: two flat layers with barely visible patches drifting through them.
// A still grid of tiny dots, and over it small flickering symbols falling diagonally.
// Around the cursor the symbols keep switching to denser ones.
// On the home page the field also carries the move to the next section: the cells light up one by one, each at
// its own random moment, until every one holds a bright, dense symbol (uFlood), and then a wave clears them from
// the center outward (uReveal).
// The symbols come from shaders/glyphs.js, drawn from line segments, so the field needs no font or texture.

import {glyphShapes} from './glyphs';

export const backgroundVertex = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const backgroundFragment = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform vec3 uBaseColor;
  uniform vec3 uGlyphColor;
  uniform float uCellSize;
  uniform float uDensity;
  uniform float uGlow;
  uniform float uPatchStrength;
  uniform float uCursorRadius;
  uniform float uFlowSpeed;
  uniform float uFlickerSpeed;
  uniform float uScrambleSpeed;
  uniform vec2 uFall;
  uniform float uPixelRatio;
  uniform float uDotSpacing;
  uniform float uDotRadius;
  uniform float uDotGlow;
  uniform float uFlood;
  uniform float uReveal;
  // 1 for the copy drawn over the whole scene during the flood: only the flooded cells, the rest see-through
  uniform float uOverlay;
  varying vec2 vUv;

  float bgHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float bgNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(bgHash(i), bgHash(i + vec2(1.0, 0.0)), f.x),
      mix(bgHash(i + vec2(0.0, 1.0)), bgHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  ${glyphShapes}

  void main() {
    vec2 px = vUv * uResolution;
    // the fall snaps to whole screen pixels: a thin stroke between two pixels
    // smears over both, so the symbols would pulse in brightness as they move
    vec2 fall = floor(uFall * uPixelRatio + 0.5) / uPixelRatio;
    vec2 grid = (px - fall) / uCellSize;
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;
    // the stroke stays one screen pixel soft at any pixel ratio
    float aa = fwidth(grid.x);

    vec2 center = (cell + 0.5) * uCellSize + fall;
    float dist = length(center - uPointer * uResolution);
    // 1 right at the cursor, fading smoothly to 0
    float near = exp(-(dist * dist) / (uCursorRadius * uCursorRadius));

    // small, barely visible patches slowly drifting through the field
    float time = uTime * uFlowSpeed;
    // they stay in place on the screen, the symbols only fall through them
    vec2 place = px / uCellSize;
    float patches = bgNoise(place * 0.07 + time) * 0.6 + bgNoise(place * 0.16 - time * 1.4) * 0.4;
    patches = smoothstep(0.35, 0.7, patches);

    // each cell turns dense on its own, so the area around the cursor has a torn edge
    bool dense = bgHash(cell + 3.7) < near * 1.3;
    int id;
    if (dense) {
      id = 4 + int(bgHash(cell + floor(uTime * uScrambleSpeed)) * 4.0);
    } else {
      // every cell flickers in its own rhythm, so the field never changes all at once
      float rhythm = uFlickerSpeed * mix(0.5, 1.5, bgHash(cell + 5.3));
      float tick = floor(uTime * rhythm + bgHash(cell + 7.9) * 10.0);
      id = int(bgHash(cell + tick) * 4.0);
    }

    // some cells stay empty, but not under the cursor
    float visible = step(bgHash(cell + 11.1), max(uDensity, near));
    float stroke = 1.0 - smoothstep(0.045 - aa, 0.045 + aa, glyphDistance(id, local));
    float brightness = uGlow * mix(1.0 - uPatchStrength, 1.0, patches);

    // how far this cell is from the screen center, 0 at the center and 1 in a corner
    float reach = length(center - 0.5 * uResolution) / length(0.5 * uResolution);
    // the filling: every cell has its own random moment, slightly earlier near the center where the cloud is,
    // so the field thickens evenly with no visible front; the clearing is a wave with a ragged edge
    float fillAt = mix(bgHash(cell + 21.7), reach, 0.25);
    float clearAt = reach + bgHash(cell + 23.1) * 0.15;
    float flooded = step(fillAt, uFlood * 1.02) * (1.0 - step(clearAt, uReveal * 1.15));
    if (flooded > 0.5) {
      int churn = 4 + int(bgHash(cell + floor(uTime * 12.0)) * 4.0);
      stroke = 1.0 - smoothstep(0.045 - aa, 0.045 + aa, glyphDistance(churn, local));
      visible = 1.0;
      brightness = 0.95;
    }

    float symbol = stroke * visible * brightness;

    // the dots sit on pixel centers, so each one stays crisp instead of spreading over four pixels
    vec2 dotCell = fract((px - 0.5) / uDotSpacing + 0.5) - 0.5;
    float dotDist = length(dotCell) * uDotSpacing;
    float dotMask = 1.0 - smoothstep(uDotRadius - 0.5, uDotRadius + 0.5, dotDist);
    float dotLight = dotMask * uDotGlow * mix(1.0 - uPatchStrength, 1.0, patches);

    vec3 color = mix(uBaseColor, uGlyphColor, max(symbol, dotLight));
    gl_FragColor = vec4(color, uOverlay > 0.5 ? flooded : 1.0);
  }
`;
