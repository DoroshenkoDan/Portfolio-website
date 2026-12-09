import {useEffect, useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Vector3} from 'three';
import {setSilhouette} from '@/webgl/sceneStatus';

// how many horizontal bands the canvas is split into, and how many points of the model are tracked
const ROWS = 160;
const SAMPLES = 5000;
const point = new Vector3();
const axis = new Vector3();
const edge = new Vector3();

const toPixels = (vector, camera, width) => (vector.project(camera).x + 1) / 2 * width;

// Tracks where the avatar is on screen, so the page text can flow around it.
// A fixed set of model vertices is projected to the screen every frame; each one widens the band
// of its row. No pixels are read back from the GPU, so it costs a few thousand vector operations.
// It also shares how far the figure can ever reach to each side (reachLeft / reachRight, in pixels):
// the figure only turns around its vertical axis, so its farthest point from that axis bounds every pose.
export default function useSilhouette(model) {
  const samples = useMemo(() => {
    const meshes = [];
    let total = 0;
    model.traverse((child) => {
      if(!child.isMesh) return;
      meshes.push(child);
      total += child.geometry.attributes.position.count;
    });
    // an even stride over all vertices of all parts, so every part is represented by its size
    const stride = Math.max(1, Math.floor(total / SAMPLES));
    return meshes.map((mesh) => {
      const {count} = mesh.geometry.attributes.position;
      const indices = [];
      for(let index = 0; index < count; index += stride) indices.push(index);
      return {mesh, indices};
    });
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
    let radius = 0;
    for(const {mesh, indices} of samples) {
      const position = mesh.geometry.attributes.position;
      for(const index of indices) {
        // model space -> world -> normalized screen (-1..1, y up) -> canvas pixels (y down)
        point.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
        radius = Math.max(radius, Math.hypot(point.x - axis.x, point.z - axis.z));
        point.project(camera);
        const row = Math.floor((1 - point.y) / 2 * ROWS);
        if(row < 0 || row >= ROWS) continue;
        const x = (point.x + 1) / 2 * size.width;
        if(x < left[row]) left[row] = x;
        if(x > right[row]) right[row] = x;
      }
    }
    // the widest a point at that distance can look: turned to the side and toward the camera at once
    outline.current.reachLeft = toPixels(edge.set(axis.x - radius, axis.y, axis.z + radius), camera, size.width);
    outline.current.reachRight = toPixels(edge.set(axis.x + radius, axis.y, axis.z + radius), camera, size.width);
    outline.current.width = size.width;
    outline.current.height = size.height;
  });
}
