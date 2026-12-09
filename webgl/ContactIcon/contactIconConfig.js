// The icon of the chosen contact on the contacts page, drawn with the site's symbols.
// Places are shares of the screen, sizes in CSS pixels.
export const contactIconConfig = {
  // the square with the icon: its center, its side as a share of the screen height (desktop) or of the smaller of
  // the screen width and height (phones, under the contact terminal), and the size of one symbol cell
  desktop: {center: [0.72, 0.5], side: 0.6, cell: 12},
  mobile: {center: [0.5, 0.75], side: 0.62, cell: 7},
  // how long the icon takes to switch to the next one, cell by cell, and how long a pulse runs, in seconds
  morph: 0.7,
  pulse: 1,
  // the symbols, the same color as the background field; the pulse goes above 1 so Bloom lights it on desktop
  color: '#d6d6dc',
  pulseGlow: 1.6,
};
