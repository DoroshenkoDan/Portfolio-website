import {BoxGeometry, Mesh, PerspectiveCamera, PMREMGenerator, Scene} from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {compileInBackground} from '@/webgl/Stage/compileQueue';

// Metal has no color of its own, it only mirrors what is around it, and the scene has nothing around.
// A small studio room (a box with a few soft light panels, built in code, no file) is rendered
// into a blurred reflection texture once per renderer and kept for every device and every visit;
// only the body materials see it, the rest of the scene does not
const studios = new WeakMap();
const SIGMA = 0.04;

export function studioFor(gl) {
  if(!studios.has(gl)) {
    const generator = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    studios.set(gl, generator.fromScene(room, SIGMA).texture);
    room.dispose();
    generator.dispose();
  }
  return studios.get(gl);
}

// The same texture made ahead of time, before the projects page needs it. Done in one go (studioFor) it blocks
// for about 300 ms, nearly all of it compiling: the room's materials and the generator's three filter shaders.
// Here those compile in the background first, so the render itself takes only a few milliseconds.
// The generator builds its filter materials only inside fromScene and has no way to hand them out, so a dry run with
// its private _renderCube replaced collects them without drawing anything (three 0.187; if that ever changes, the
// dry run finds nothing and the real render compiles them as before, only blocking)
export async function prepareStudio(gl) {
  if(studios.has(gl)) return;
  const room = new RoomEnvironment();
  const camera = new PerspectiveCamera(90, 1, 0.1, 100);
  await compileInBackground(gl, room, camera, room);

  const generator = new PMREMGenerator(gl);
  const filters = new Set();
  generator._renderCube = (target, lod, material) => filters.add(material);
  generator.fromScene(room, SIGMA).dispose();
  delete generator._renderCube;

  const box = new BoxGeometry(1, 1, 1);
  const holder = new Scene();
  filters.forEach((material) => holder.add(new Mesh(box, material)));
  await compileInBackground(gl, holder, camera, holder);
  box.dispose();

  if(!studios.has(gl)) studios.set(gl, generator.fromScene(room, SIGMA).texture);
  room.dispose();
  generator.dispose();
}
