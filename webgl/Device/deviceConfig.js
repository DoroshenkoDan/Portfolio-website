// Settings shared by every device on the projects page
export const deviceConfig = {
  // light sway around the resting angle, left and right: amplitude in radians (0.06 is about 3.5°) and speed;
  // one full swing there and back takes 2π / swaySpeed seconds, about 10 s now
  swayAngle: 0.06,
  swaySpeed: 0.6,
  // one full turn between projects as [seconds, degrees] keyframes; the motion between them is smooth.
  // 180° is the back with the logo: the turn slows down over 160-200° so the logo can be read.
  // The narrower that range for the same time, the closer the device comes to a full stop.
  // The last time is the whole turn; the slider ignores input for this long.
  // Keep the angles growing and the last one at 360.
  turnKeyframes: [
    [0, 0],
    [0.6, 160],
    [0.95, 200],
    [1.65, 360],
  ],
  // logo brightness: 1 is plain white with no glow, higher glows stronger
  logoGlow: 1.5,
  // body finish of every device, close to Apple Space Black anodized aluminium:
  // color tints the metal; metalness 1 is pure metal, 0 is plastic; roughness 0 is a mirror, 1 is fully matte;
  // reflection is how strongly the metal shows the soft studio room around it (RoomEnvironment, see DeviceModel)
  body: {color: '#2e2d30', metalness: 0.9, roughness: 0.4, reflection: 0.7},
};

export const turnDuration = deviceConfig.turnKeyframes.at(-1)[0];

// Each device: its file, where the project picture goes, where the logo sits and how it stands in the scene.
// The camera sees about 1.4 scene units in height.
export const laptop = {
  file: '/models/modern_slim_laptop.glb',
  // which project picture it shows (a field of data/projects.js)
  screenField: 'screen',
  // the screen mesh and how its own axes lie: the picture runs left to right along u and bottom to top along v;
  // -1 flips an axis
  screen: {mesh: 'Screen_Screen_0', u: ['x', 1], v: ['y', 1]},
  // fit the whole model to this size along this axis, in scene units
  fit: {axis: 'x', size: 1.1},
  // place in the scene: moved right so the project terminal on the left has room
  position: [0.25, 0.05, 0],
  // resting turn around the vertical axis in radians; negative turns the screen to the left.
  // -0.1 points the screen straight at the camera (camera at z = 2.6, laptop at x = 0.25)
  yaw: -0.1,
  // forward tilt in radians, so the keyboard is visible from the camera
  tilt: 0.3,
  // the materials that get the shared body finish: the body with the lid back, and the border around the lid
  bodyMaterials: ['Base', 'Screen_Shiny_Border'],
  // changes to the shared body finish for this device only: the top of the base faces up, toward the brightest
  // panels of the studio room and the scene light, so it needs a weaker reflection to look as dark as the phone
  body: {reflection: 0.3},
  // the logo sits next to this mesh (the lid back, at z = -0.004 of the lid's own space,
  // about 0.336 x 0.24 with its center at y = 0.122); width in the model's own units
  logo: {besideMesh: 'Screen_Frame_Base_0', position: [0, 0.122, -0.0045], width: 0.12},
};

export const phone = {
  file: '/models/modern_phone.glb',
  screenField: 'screenMobile',
  // the screen lies flat in x-y facing +z: x runs left to right, y from the bottom up
  screen: {mesh: 'Object_8', u: ['x', 1], v: ['y', 1]},
  fit: {axis: 'y', size: 0.85},
  // centered between the slide progress under the header and the collapsed project terminal;
  // the opened terminal covers its lower part
  position: [0, 0.09, 0],
  yaw: 0,
  tilt: 0.1,
  // the back panel, and the side frame (its material also covers the rim of the camera block)
  bodyMaterials: ['COLOUR_Black_Backpanel', 'IBL_COLOUR_Black_Side_Panel'],
  // the phone stands upright facing +z, about 0.072 x 0.147, the back panel at z = -0.0038;
  // the logo sits in the middle of the back, a little above where the maker's mark was (y = 0.075, removed from the file);
  // the camera block starts at y = 0.126
  logo: {besideMesh: null, position: [0, 0.088, -0.0041], width: 0.038},
};
