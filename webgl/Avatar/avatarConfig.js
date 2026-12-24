export const avatarConfig = {
  // where the figure stands, in scene units (the camera sees about 1.4 in height)
  position: {desktop: [0, -0.49, 0], mobile: [0, -0.49, 0]},
  // how big it is: its height in scene units
  scale: {desktop: 0.84, mobile: 0.79},
  rotation: {
    // the turn comes from the scroll alone, so the same scroll position always shows the same pose
    turns: 2,
    // how fast the rotation catches up with the scroll: higher is snappier, lower is smoother
    damping: 4,
    // sway while the page is still: amplitude in radians and speed
    swayAngle: 0.1,
    swaySpeed: 0.5,
  },
  // the figure crumbles into symbols as the page scrolls down and gathers back on the way up
  dissolve: {
    // where it starts and where it is fully gone, as a share of the home page story (see webgl/storyConfig.js):
    // after the text has gone, and done just before the end of the page
    from: 0.6,
    to: 0.95,
    // how fast it follows the scroll: higher is snappier, lower is smoother
    damping: 5,
    // how many symbols the figure turns into
    count: {desktop: 9000, mobile: 4500},
    // symbol size in CSS pixels, and their color, the same as the background field
    size: 10,
    color: '#d6d6dc',
    // how far the symbols fly out and how much they rise, in model units (the figure is about 1 tall)
    distance: 0.45,
    rise: 0.18,
    // the line along the cut; above 1 Bloom makes it glow on desktop
    edge: [1.6, 1.6, 1.7],
  },
  // above this height (model units, the figure is about 1 tall) the light levels blend smoothly instead of in hard
  // steps, so the face has no sharp shadow lines; blend is half the band where it goes from one to the other
  softHead: {neck: 0.8, blend: 0.05},
  // after the first-visit intro the figure fades in with the rest of the page, in ms
  reveal: {duration: 700},
};
