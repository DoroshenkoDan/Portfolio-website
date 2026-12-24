import {HalfFloatType, WebGLRenderTarget} from 'three';

// A shader is compiled on the first frame that draws it, and that frame waits for it: a flood, a page coming in
// or the first glow would stall for tens to hundreds of milliseconds. The jobs queued here compile those shaders
// ahead of time, in idle moments after the page has shown, one job at a time.
// Where the browser has KHR_parallel_shader_compile the driver compiles in the background and compileAsync only waits;
// without it each job still blocks, but in an idle moment instead of in the middle of a transition.
const jobs = [];
let running = false;
let stage = null;
let scenePending = false;

function idle() {
  return new Promise((resolve) => {
    if(window.requestIdleCallback) window.requestIdleCallback(resolve, {timeout: 2000});
    else setTimeout(resolve, 200);
  });
}

async function run() {
  running = true;
  while(jobs.length) {
    await idle();
    // the first-visit intro runs its own animation, so only the jobs the hand-over itself needs run under it
    const intro = 'intro' in document.documentElement.dataset;
    const index = intro ? jobs.findIndex((item) => item.early) : 0;
    if(index < 0) continue;
    const [{job}] = jobs.splice(index, 1);
    try {
      await job();
    } catch(error) {
      console.error(error);
    }
  }
  running = false;
}

// early jobs go first and may run while the intro is still on screen
export function warmUp(job, {early = false} = {}) {
  if(early) jobs.splice(jobs.findLastIndex((item) => item.early) + 1, 0, {job, early});
  else jobs.push({job, early});
  if(!running) run();
}

// The scene is drawn into the effect composer's buffer, not straight to the screen, and the shader depends on that
// (no tone mapping, linear color), so a render target is bound for the compile, or the shader would be built again
// on its first frame. lights is the scene whose lights the materials will be drawn with.
export function compileInBackground(gl, object, camera, lights) {
  const target = new WebGLRenderTarget(1, 1, {type: HalfFloatType, depthBuffer: false});
  const previous = gl.getRenderTarget();
  gl.setRenderTarget(target);
  const compiled = gl.compileAsync(object, camera, lights);
  gl.setRenderTarget(previous);
  target.dispose();
  return compiled;
}

// Lights are gathered only from visible objects, and the figures are hidden under the intro (HiddenDuringIntro):
// a shader compiled then would count fewer lights than it is drawn with and be built again. The hidden parents
// of object are shown just for the moment the compile is set up (it reads the scene right away) and hidden again
export function whileShown(object, start) {
  const hidden = [];
  for(let parent = object.parent; parent; parent = parent.parent) {
    if(!parent.visible) {
      hidden.push(parent);
      parent.visible = true;
    }
  }
  try {
    return start();
  } finally {
    hidden.forEach((parent) => { parent.visible = false; });
  }
}

export function setWarmupStage(gl, scene, camera) {
  stage = {gl, scene, camera};
}

// compiles everything in the main scene, hidden objects included: the flood overlay, the crumbling points, the about
// head's square. Already compiled shaders only cost a lookup, so it is queued again whenever new objects arrive
export function warmUpScene() {
  if(scenePending) return;
  scenePending = true;
  warmUp(() => {
    scenePending = false;
    if(!stage) return null;
    return compileInBackground(stage.gl, stage.scene, stage.camera, stage.scene);
  });
}
