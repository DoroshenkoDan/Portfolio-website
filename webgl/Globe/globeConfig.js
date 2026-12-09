// The globe on the contacts page.
// The camera sees about 1.4 scene units in height and about 2.5 in width on a 16:9 screen.
export const globeConfig = {
  // black and white land picture and the country borders, both built once by the scripts in scripts/globe
  landMask: '/textures/globe/land.png',
  borders: '/textures/globe/borders.json',
  radius: 0.4,
  // right of the contact terminal
  position: [0.55, 0.02, 0],
  // on phones, under the contact terminal: where the globe center sits as a share of the screen height
  // from the top, and its diameter, the smaller of a share of the screen width and of the screen height
  mobile: {centerY: 0.73, width: 0.82, height: 0.4},
  color: '#d6d6dc',
  // the dark body under the map, and how much of the background it hides: 1 is fully solid
  body: '#060609',
  bodyOpacity: 0.92,
  // brightness of the land fill, of the sea, and of the edge glow
  landFill: 0.2,
  seaFill: 0.012,
  rimGlow: 0.35,
  // the grid of meridians and parallels: degrees between lines, and how bright they are
  gridStep: 15,
  gridGlow: 0.22,
  // all borders and coastlines: how visible they are
  borderOpacity: 0.75,
  // the home country and the visitor's country are outlined brighter and thicker; above 1 Bloom makes them glow
  homeGlow: 1.2,
  homeWidth: 2,
  visitorGlow: 1,
  visitorWidth: 1.5,
  // the place markers are towers rising out of the surface: heights in scene units (the radius is 0.4),
  // the dot on top, and the mast width in screen pixels; glow slightly above 1 gives a soft Bloom halo
  markers: {
    homeHeight: 0.07,
    visitorHeight: 0.045,
    homeGlow: 1.15,
    visitorGlow: 1,
    dotSize: 0.004,
    lineWidth: 1.5,
  },
  // the globe turns to show home and the visitor, then sways around that angle: amplitude in radians and speed
  swayAngle: 0.35,
  swaySpeed: 0.12,
  // extra tilt toward the north, so Europe is not on the very top edge
  tilt: 0.25,
  // how far the cursor turns the globe, in radians at the screen edge
  pointerTurn: 0.12,
  // the arc: how high it rises over the middle, as a share of the radius; one signal run in seconds, and the pause
  arcLift: 0.25,
  signalTime: 1.6,
  signalPause: 1.4,
  // brighter than 1, so Bloom makes the signal glow
  signalGlow: 2.5,
  // closer than this to home the visitor counts as local: one merged marker and no arc
  localKm: 150,
};
