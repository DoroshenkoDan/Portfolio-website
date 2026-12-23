// The home page told as one story by scrolling. Progress 0 is the top of the page, 1 is its very bottom, the same
// as the HUD's scroll progress (modules/home/HomeTrack.js).
// On the way: two columns of text scroll up from the bottom of the screen and out at the top, stepping around the
// avatar (modules/home/HomeColumns.js), then the avatar crumbles into symbols (see Avatar/avatarConfig.js).
// At the end of any page, scrolling on fills the screen with symbols and opens the next page; at the start of
// a page, scrolling up does the same toward the previous one (components/layout/PageTransition).
export const storyConfig = {
  transition: {
    // the parts that play by themselves, in seconds: the filling after a click or a key, and the clearing
    fill: 0.8,
    clear: 0.8,
    // how far to scroll past the edge of a page to fill the screen: pixels for a wheel or a trackpad,
    // a share of the screen height for a finger; higher is harder to trigger
    wheelFull: 300,
    touchFull: 0.45,
    // a pause in the wheel events longer than this (ms) starts a new gesture; a gesture that starts at the edge of
    // the page fills the screen at once, and one that arrives there only if the wheel keeps turning (inertia doesn't)
    wheelGap: 200,
    // without new input for this long (ms) the symbols start to retreat: after a wheel step, and after a lifted finger;
    // a full screen of them takes this long (ms) to go
    wheelIdle: 400,
    idle: 150,
    retreat: 400,
    // the page's own content has faded out by this share of the filling, and comes back at this share of the clearing
    contentGone: 0.6,
    uncover: 0.55,
    // how long to wait for the next page (ms) before the symbols clear anyway
    arrivalTimeout: 4000,
  },
};
