import {BufferAttribute, BufferGeometry, Color, MathUtils, Matrix4, Points, ShaderMaterial, Vector2, Vector3} from 'three';
import {applyDissolve, dissolvePointsFragment, dissolvePointsVertex} from '@/webgl/shaders/dissolve';
import {avatarConfig} from './avatarConfig';

const point = new Vector3();

// the transform from a part of the model to the model's root, read from the parts' own position,
// rotation and scale; the dissolve works in the root's space, so every part agrees on where "the head" is
export function matrixToRoot(object, root) {
  const matrix = new Matrix4();
  const step = new Matrix4();
  for(let node = object; node && node !== root; node = node.parent) {
    step.compose(node.position, node.quaternion, node.scale);
    matrix.premultiply(step);
  }
  return matrix;
}

// repeatable random numbers, so the figure crumbles the same way on every visit
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Prepares the dissolve on a freshly cloned model: every material gets the cut, a cloud of symbol points
// sampled from the surface is added as a child (so it turns with the figure), and the shared values go to
// root.userData.dissolve for useDissolve to drive. Call it after the materials are in place.
export function attachDissolve(root, count) {
  const {size, color, distance, rise, edge} = avatarConfig.dissolve;
  const meshes = [];
  let total = 0;
  root.traverse((child) => {
    if(!child.isMesh) return;
    meshes.push({mesh: child, toRoot: matrixToRoot(child, root)});
    total += child.geometry.attributes.position.count;
  });

  // an even stride over all vertices of all parts, so every part gives symbols by its size
  const stride = Math.max(1, Math.floor(total / count));
  const positions = [];
  let low = Infinity;
  let high = -Infinity;
  for(const {mesh, toRoot} of meshes) {
    const attribute = mesh.geometry.attributes.position;
    for(let index = 0; index < attribute.count; index += stride) {
      point.fromBufferAttribute(attribute, index).applyMatrix4(toRoot);
      positions.push(point.x, point.y, point.z);
      low = Math.min(low, point.y);
      high = Math.max(high, point.y);
    }
  }

  const uniforms = {
    uDissolve: {value: 0},
    uDissolveBounds: {value: new Vector2(low, high)},
    uDissolveEdge: {value: new Color(...edge)},
  };
  for(const {mesh, toRoot} of meshes) applyDissolve(mesh.material, uniforms, toRoot);

  // each symbol flies mostly outward from the figure's axis, with some randomness and a little lift
  const next = random(7);
  const amount = positions.length / 3;
  const directions = new Float32Array(amount * 3);
  const seeds = new Float32Array(amount);
  const outward = new Vector3();
  for(let index = 0; index < amount; index += 1) {
    outward.set(positions[index * 3], 0, positions[index * 3 + 2]);
    if(outward.lengthSq() > 0) outward.normalize();
    outward.x += (next() - 0.5) * 1.2;
    outward.y = (next() - 0.3) * 0.8;
    outward.z += (next() - 0.5) * 1.2;
    outward.normalize().multiplyScalar(0.5 + next() * 0.5);
    directions.set([outward.x, outward.y, outward.z], index * 3);
    seeds[index] = next();
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('aDirection', new BufferAttribute(directions, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));

  const material = new ShaderMaterial({
    vertexShader: dissolvePointsVertex,
    fragmentShader: dissolvePointsFragment,
    uniforms: {
      uDissolve: uniforms.uDissolve,
      uDissolveBounds: uniforms.uDissolveBounds,
      uTime: {value: 0},
      uSize: {value: size},
      uPixelRatio: {value: 1},
      uDistance: {value: distance},
      uRise: {value: rise},
      uColor: {value: new Color(color)},
      uFlood: {value: 0},
    },
    transparent: true,
    depthWrite: false,
  });

  const points = new Points(geometry, material);
  // the cloud flies beyond the figure's own bounds, so it is never culled for being off its box
  points.frustumCulled = false;
  // the UV lamp raycasts the whole figure; the symbols must not catch its beam
  points.raycast = () => {};
  points.visible = false;
  root.add(points);
  root.userData.dissolve = {uniforms, points};
}

// Drives the dissolve from the home page story, once per frame: it follows the story progress (0..1) with a little
// easing, so scrolling down crumbles the figure and scrolling up gathers it back. When the symbols flood the
// screen, the cloud flies apart past the edges and fades, leaving the screen to the background's wave.
export function updateDissolve(dissolve, progress, flood, delta, pixelRatio) {
  const {from, to, damping} = avatarConfig.dissolve;
  const {uniforms, points} = dissolve;
  const target = MathUtils.clamp((progress - from) / (to - from), 0, 1);
  // a jump across most of the story (opening the about section directly, a menu link) skips the easing,
  // so the whole figure doesn't flash up and crumble on its way
  if(Math.abs(uniforms.uDissolve.value - target) > 0.5) uniforms.uDissolve.value = target;
  uniforms.uDissolve.value = MathUtils.damp(uniforms.uDissolve.value, target, damping, delta);
  if(Math.abs(uniforms.uDissolve.value - target) < 0.0005) uniforms.uDissolve.value = target;
  points.visible = uniforms.uDissolve.value > 0 && flood < 1;
  points.material.uniforms.uFlood.value = flood;
  points.material.uniforms.uTime.value += delta;
  points.material.uniforms.uPixelRatio.value = pixelRatio;
}
