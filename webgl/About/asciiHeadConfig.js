// The head on the about section, drawn with the site's symbols. Places are shares of the screen, sizes in CSS pixels.
export const asciiHeadConfig = {
  // the square with the bust stands on the bottom edge of the screen: its horizontal center, its side as a share of
  // the screen height (desktop) or of the screen width (phones, never taller than maxHeight of the screen),
  // and the size of one symbol cell
  desktop: {centerX: 0.704, side: 0.95, cell: 9},
  mobile: {centerX: 0.5, side: 1.05, maxHeight: 0.62, cell: 7},
  // the part of the model the camera looks at, in model units (the figure stands on y = 0 and is about 1 tall),
  // and how far the camera stands; the field of view decides how much of the shoulders fits in
  aim: 0.84,
  distance: 0.95,
  fov: 24,
  // where the neck is, in model units, and over how much height the head's turn blends into the body's
  neck: 0.8,
  blend: 0.05,
  // the slow turn on its own (amplitude in radians and speed), how far the cursor turns the head,
  // and how much of the head's turn the body follows
  sway: 0.3,
  swaySpeed: 0.25,
  follow: {x: 0.3, y: 0.8},
  body: 0.15,
  // how fast it eases toward the cursor
  damping: 3,
  // how fast it dims and lights up again between the slides on phones
  fadeDamping: 6,
  // the brightest symbols
  color: '#ffffff',
  // how bright the symbols are, as shares of the color: the model's black parts in shadow and in full light,
  // then its white parts in shadow and in full light
  shades: [0.12, 0.5, 0.45, 1],
  // how much folds and face features are sharpened (0 = off)
  relief: 1.5,
};
