// Background: two flat layers with barely visible patches drifting through them.
// A still grid of tiny dots, and over it small flickering symbols falling diagonally.
// Around the cursor the symbols keep switching to denser ones.
// The field also carries the move between pages: bright, dense symbols close in from the edges of the screen to its
// center (uFlood), and then a wave clears them from the center outward (uReveal).
// The symbols come from shaders/glyphs.js, drawn from line segments, so the field needs no font or texture.

import {glyphShapes} from './glyphs';

const hashChunk = /* glsl */ `
  float bgHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
`;

// The patches are a smooth value noise whose grid points stand about 90 and 200 screen pixels apart, so they hardly
// change over a few pixels: working them out for every pixel of the screen spent about half of the field's time.
// This pass works them out once per frame on a coarse grid, one texel every uStep screen pixels, and the field
// blends the nearest four (see backgroundPatchesStep); the blend is off by far less than one step of 8-bit color.
export const backgroundPatchesVertex = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const backgroundPatchesFragment = /* glsl */ `
  uniform float uTime;
  uniform float uCellSize;
  uniform float uFlowSpeed;
  uniform float uStep;

  ${hashChunk}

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

  void main() {
    // texel i stands for screen pixel i * uStep
    vec2 px = floor(gl_FragCoord.xy) * uStep;
    float time = uTime * uFlowSpeed;
    vec2 place = px / uCellSize;
    float patches = bgNoise(place * 0.07 + time) * 0.6 + bgNoise(place * 0.16 - time * 1.4) * 0.4;
    gl_FragColor = vec4(smoothstep(0.35, 0.7, patches), 0.0, 0.0, 1.0);
  }
`;

// screen pixels between two texels of the patch grid
export const backgroundPatchesStep = 8;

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
  // the patches, worked out once per frame on a coarse grid (backgroundPatchesFragment): a texel every
  // uPatchStep screen pixels, uPatchSize texels across
  uniform sampler2D uPatches;
  uniform float uPatchStep;
  uniform vec2 uPatchSize;
  varying vec2 vUv;

  ${hashChunk}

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

    // Most of the work below is skipped where it cannot change the pixel, so the picture stays exactly the same:
    // no flood math while no flood plays, and no symbol in an empty cell or outside the symbol's box.

    // how far this cell is from the screen center, 0 at the center and 1 in a corner;
    // both are waves with a ragged edge: the filling runs from the corners in, the clearing from the center out.
    // The filling starts a little above 0, so with uFlood at 0 no cell is flooded
    float flooded = 0.0;
    if (uFlood > 0.0) {
      float reach = length(center - 0.5 * uResolution) / length(0.5 * uResolution);
      float fillAt = max(1.0 - reach, 0.0) + bgHash(cell + 21.7) * 0.15 + 0.001;
      float clearAt = reach + bgHash(cell + 23.1) * 0.15;
      flooded = step(fillAt, uFlood * 1.16) * (1.0 - step(clearAt, uReveal * 1.15));
    }

    // the copy over the scene shows only the flooded cells, the rest is fully see-through
    if (uOverlay > 0.5 && flooded < 0.5) {
      gl_FragColor = vec4(uBaseColor, 0.0);
      return;
    }

    // every symbol lies within 0.28 x 0.32 of its cell center, and its stroke fades out by 0.045 + aa;
    // farther than that (checked against the box, which is never farther than the strokes) the stroke is exactly 0
    bool inBox = max(abs(local.x) - 0.28, abs(local.y) - 0.32) < 0.045 + aa;

    // stroke * visible: how much of the symbol covers this pixel
    float lit = 0.0;
    float brightness = 0.95;
    if (flooded > 0.5) {
      if (inBox) {
        int churn = 4 + int(bgHash(cell + floor(uTime * 12.0)) * 4.0);
        lit = 1.0 - smoothstep(0.045 - aa, 0.045 + aa, glyphDistance(churn, local));
      }
    } else {
      float dist = length(center - uPointer * uResolution);
      // 1 right at the cursor, fading smoothly to 0
      float near = exp(-(dist * dist) / (uCursorRadius * uCursorRadius));
      // some cells stay empty, but not under the cursor
      bool visible = max(uDensity, near) >= bgHash(cell + 11.1);
      if (visible && inBox) {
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
        lit = 1.0 - smoothstep(0.045 - aa, 0.045 + aa, glyphDistance(id, local));
      }
    }

    // the dots sit on pixel centers, so each one stays crisp instead of spreading over four pixels
    vec2 dotCell = fract((px - 0.5) / uDotSpacing + 0.5) - 0.5;
    float dotDist = length(dotCell) * uDotSpacing;
    float dotMask = 1.0 - smoothstep(uDotRadius - 0.5, uDotRadius + 0.5, dotDist);

    // small, barely visible patches slowly drifting through the field; they stay in place on the screen,
    // the symbols only fall through them. Texel i of the patch grid holds the patches at pixel i * uPatchStep,
    // so the hardware's linear filtering blends the nearest grid points
    float patches = texture2D(uPatches, (px / uPatchStep + 0.5) / uPatchSize).r;
    float shade = mix(1.0 - uPatchStrength, 1.0, patches);
    if (flooded < 0.5) brightness = uGlow * shade;

    float symbol = lit * brightness;
    float dotLight = dotMask * uDotGlow * shade;

    vec3 color = mix(uBaseColor, uGlyphColor, max(symbol, dotLight));
    gl_FragColor = vec4(color, uOverlay > 0.5 ? flooded : 1.0);
  }
`;
