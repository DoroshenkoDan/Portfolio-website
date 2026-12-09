// The home page told as one story by scrolling. Progress 0 is the top of the page, 1 is its very bottom, the same
// as the HUD's scroll progress (modules/home/HomeTrack.js keeps the about section out of the page meanwhile).
// On the way: two columns of text scroll up from the bottom of the screen and out at the top, stepping around the
// avatar (modules/home/HomeColumns.js), then the avatar crumbles into symbols (see Avatar/avatarConfig.js). Scrolling on at the very bottom plays the move to the
// about section by itself; scrolling up at the top of the about section plays it back.
export const storyConfig = {
  // the move between the story and the about section, in seconds: the symbols fill the screen, the page jumps
  // to the other part underneath them, and they clear away
  transition: {fill: 0.8, clear: 0.8},
};

// how far along a stage is, 0 before it starts and 1 once it is over
export const stage = (progress, [from, to]) => Math.min(1, Math.max(0, (progress - from) / (to - from)));
