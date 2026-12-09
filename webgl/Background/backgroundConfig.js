export const backgroundConfig = {
  // the background behind the symbols, same as --color-bg
  baseColor: '#08080b',
  glyphColor: '#d6d6dc',
  // size of one symbol's cell, in screen pixels
  cellSize: 14,
  // share of cells that hold a symbol: 1 fills the whole field
  density: 0.35,
  // how bright the symbols are
  glow: 0.09,
  // how much darker the patches are: 0 is no patches, 1 is fully black
  patchStrength: 0.2,
  // size of the area around the cursor where the symbols get denser, in screen pixels
  cursorRadius: 85,
  // how fast the dim patches drift
  flowSpeed: 0.15,
  // how many times per second a symbol of the field changes, on average
  flickerSpeed: 0.1,
  // how fast the symbols fall, in screen pixels per second: negative x is left, negative y is down
  fallX: -14,
  fallY: -14,
  // the still grid of dots: distance between dots and dot radius in screen pixels, and brightness
  dotSpacing: 6,
  dotRadius: 0.7,
  dotGlow: 0.035,
  // how many times per second the symbols under the cursor change
  scrambleSpeed: 5,
};
