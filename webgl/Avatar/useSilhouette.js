import {useEffect, useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Matrix4, Vector3} from 'three';
import {setSilhouette} from '@/webgl/sceneStatus';

// how many horizontal bands the canvas is split into, and how many points of the model are tracked
const ROWS = 160;
const SAMPLES = 5000;
const point = new Vector3();
const axis = new Vector3();
const edge = new Vector3();
const toScreen = new Matrix4();

const toPixels = (vector, camera, width) => (vector.project(camera).x + 1) / 2 * width;

// Tracks where the avatar is on screen, so the page text can flow around it.
// A fixed set of model vertices is projected to the screen every frame; each one widens the band
// of its row. No pixels are read back from the GPU, so it costs a few thousand vector operations.
// It also shares how far the figure can ever reach to each side (reachLeft / reachRight, in pixels):
// the figure only turns around its vertical axis, so its farthest point from that axis bounds every pose.
export default function useSilhouette(model) {
  // the sampled vertices of every part, copied out once as plain numbers (x, y, z one after another), and the
  // farthest of them from the figure's vertical axis in the figure's own space. The figure only turns around that
  // axis and is scaled evenly, so on screen that distance is just this one times the scale, in every pose
  const {samples, radius: ownRadius} = useMemo(() => {
    const meshes = [];
    let total = 0;
    model.traverse((child) => {
      if(!child.isMesh) return;
      meshes.push(child);
      total += child.geometry.attributes.position.count;
    });
    // an even stride over all vertices of all parts, so every part is represented by its size
    const stride = Math.max(1, Math.floor(total / SAMPLES));
    let radius = 0;
    const parts = meshes.map((mesh) => {
      // where the part sits inside the figure: its own transforms up to the figure's root
      const toRoot = new Matrix4();
      for(let node = mesh; node && node !== model; node = node.parent) {
        toRoot.premultiply(new Matrix4().compose(node.position, node.quaternion, node.scale));
      }
      const position = mesh.geometry.attributes.position;
      const points = [];
      for(let index = 0; index < position.count; index += stride) {
        point.fromBufferAttribute(position, index);
        points.push(point.x, point.y, point.z);
        point.applyMatrix4(toRoot);
        radius = Math.max(radius, Math.hypot(point.x, point.z));
      }
      return {mesh, points: Float64Array.from(points)};
    });
    return {samples: parts, radius};
  }, [model]);

  const outline = useRef(null);

  useEffect(() => {
    outline.current = {
      left: new Float32Array(ROWS), right: new Float32Array(ROWS), rows: ROWS, width: 1, height: 1, reachLeft: 0, reachRight: 0,
    };
    setSilhouette(outline.current);
    return () => setSilhouette(null);
  }, []);

  useFrame(({camera, size}) => {
    if(!outline.current) return;
    const {left, right} = outline.current;
    left.fill(Infinity);
    right.fill(-Infinity);
    model.getWorldPosition(axis);

    for(const {mesh, points} of samples) {
      // model space -> world -> camera -> clip space in one matrix: the same steps as Vector3.project after the
      // world transform, done once per part instead of three matrix products per point
      toScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
      const e = toScreen.elements;
      for(let i = 0; i < points.length; i += 3) {
        const x = points[i];
        const y = points[i + 1];
        const z = points[i + 2];
        const w = e[3] * x + e[7] * y + e[11] * z + e[15];
        // normalized screen (-1..1, y up) -> canvas pixels (y down)
        const screenY = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
        const row = Math.floor((1 - screenY) / 2 * ROWS);
        if(row < 0 || row >= ROWS) continue;
        const screenX = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
        const pixel = (screenX + 1) / 2 * size.width;
        if(pixel < left[row]) left[row] = pixel;
        if(pixel > right[row]) right[row] = pixel;
      }
    }
    // the widest a point at that distance can look: turned to the side and toward the camera at once
    const radius = ownRadius * model.scale.x;
    outline.current.reachLeft = toPixels(edge.set(axis.x - radius, axis.y, axis.z + radius), camera, size.width);
    outline.current.reachRight = toPixels(edge.set(axis.x + radius, axis.y, axis.z + radius), camera, size.width);
    outline.current.width = size.width;
    outline.current.height = size.height;
  });
}
