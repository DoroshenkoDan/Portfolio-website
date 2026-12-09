import {useEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {useFBO, useGLTF} from '@react-three/drei';
import {AmbientLight, Color, DirectionalLight, MathUtils, Matrix4, MeshLambertMaterial, NearestFilter, PerspectiveCamera, Scene} from 'three';
import useMediaQuery from '@/hooks/useMediaQuery';
import {getTransition} from '@/webgl/sceneStatus';
import {asciiHeadFragment, asciiHeadVertex} from '@/webgl/shaders/asciiHead';
import {asciiHeadConfig} from './asciiHeadConfig';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';
const clearColor = new Color();

// The model is one stiff figure with no skeleton, so the head turns on its own in the vertex shader: everything
// above the neck takes the head's turn, everything below the body's smaller turn, blended across the neck.
// The parts are baked into the model's own space first, so "above the neck" means the same height for every part.
const bendChunk = /* glsl */ `
  uniform float uHeadYaw;
  uniform float uHeadPitch;
  uniform float uBodyYaw;
  uniform vec2 uNeck;

  mat3 bendAt(float height) {
    float head = smoothstep(uNeck.x - uNeck.y, uNeck.x + uNeck.y, height);
    float yaw = mix(uBodyYaw, uHeadYaw, head);
    float pitch = uHeadPitch * head;
    mat3 turn = mat3(cos(yaw), 0.0, -sin(yaw), 0.0, 1.0, 0.0, sin(yaw), 0.0, cos(yaw));
    mat3 nod = mat3(1.0, 0.0, 0.0, 0.0, cos(pitch), sin(pitch), 0.0, -sin(pitch), cos(pitch));
    return turn * nod;
  }
`;

function bendMaterial(uniforms) {
  const material = new MeshLambertMaterial({color: '#ffffff'});
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        ${bendChunk}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = bendAt(position.y) * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // the nod pivots on the neck, the turn on the figure's vertical axis
        vec3 neck = vec3(0.0, uNeck.x, 0.0);
        transformed = bendAt(position.y) * (transformed - neck) + neck;`);
  };
  return material;
}

// the bust on its own little stage: a plain white copy of the avatar under soft light, so the shading alone tells the
// symbols how dense to be; built outside React's render and driven every frame through the ref
function buildStage(source) {
  const {aim, distance, fov, neck, blend} = asciiHeadConfig;
  const uniforms = {
    uHeadYaw: {value: 0},
    uHeadPitch: {value: 0},
    uBodyYaw: {value: 0},
    uNeck: {value: [neck, blend]},
  };
  const scene = new Scene();
  const model = source.clone(true);
  model.updateMatrixWorld(true);
  const toModel = new Matrix4().copy(model.matrixWorld).invert();
  const disposables = [];
  model.traverse((child) => {
    if(!child.isMesh) return;
    child.geometry = child.geometry.clone().applyMatrix4(new Matrix4().multiplyMatrices(toModel, child.matrixWorld));
    child.position.set(0, 0, 0);
    child.quaternion.identity();
    child.scale.set(1, 1, 1);
    child.material = bendMaterial(uniforms);
    disposables.push(child.geometry, child.material);
  });
  model.traverse((child) => {
    if(child !== model && !child.isMesh) {
      child.position.set(0, 0, 0);
      child.quaternion.identity();
      child.scale.set(1, 1, 1);
    }
  });
  model.position.set(0, 0, 0);
  model.quaternion.identity();
  model.scale.set(1, 1, 1);
  scene.add(model);
  scene.add(new AmbientLight('#ffffff', 0.35));
  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(1.4, 2, 2);
  scene.add(key);
  const rim = new DirectionalLight('#ffffff', 0.9);
  rim.position.set(-2, 1, -1.5);
  scene.add(rim);
  const camera = new PerspectiveCamera(fov, 1, 0.05, 10);
  camera.position.set(0, aim, distance);
  camera.lookAt(0, aim, 0);
  return {scene, camera, uniforms, disposables, yaw: 0, pitch: 0, time: 0};
}

// The about section's head: the avatar's bust drawn with the site's symbols. It is rendered into a texture with one
// pixel per symbol cell, then a flat square over the scene turns every pixel into a symbol (see shaders/asciiHead.js).
// The square stands on the bottom edge of the screen; the head sways and turns toward the cursor, the body barely
// follows. It shows only on the about section, coming in as the flood clears.
export default function AsciiHead() {
  const {scene} = useGLTF('/models/Colored.glb');
  const size = useThree((state) => state.size);
  const mobile = useMediaQuery(MOBILE_QUERY);
  const stage = useRef(null);
  const square = useRef();

  const layout = mobile ? asciiHeadConfig.mobile : asciiHeadConfig.desktop;
  const side = mobile
    ? Math.min(size.width * layout.side, size.height * layout.maxHeight)
    : size.height * layout.side;
  const grid = Math.max(8, Math.round(side / layout.cell));
  const target = useFBO(grid, grid, {minFilter: NearestFilter, magFilter: NearestFilter});

  useEffect(() => {
    stage.current = buildStage(scene);
    return () => {
      stage.current.disposables.forEach((item) => item.dispose());
      stage.current = null;
    };
  }, [scene]);

  const uniforms = useMemo(() => ({
    uRect: {value: [0, 0, 1, 1]},
    uMap: {value: null},
    uGrid: {value: 1},
    uColor: {value: new Color(asciiHeadConfig.color)},
    uFade: {value: 0},
    uTime: {value: 0},
  }), []);

  useFrame(({gl, pointer}, delta) => {
    const rig = stage.current;
    if(!rig || !square.current) return;
    const {flood, reveal} = getTransition();
    // on the about section the flood is full and cleared away (both 1); the head comes in as it clears
    const shown = flood >= 1 ? reveal : 0;
    square.current.visible = shown > 0;
    if(!square.current.visible) return;

    const {sway, swaySpeed, follow, body, damping} = asciiHeadConfig;
    rig.time += delta;
    rig.yaw = MathUtils.damp(rig.yaw, pointer.x * follow.y, damping, delta);
    rig.pitch = MathUtils.damp(rig.pitch, -pointer.y * follow.x, damping, delta);
    const headYaw = rig.yaw + Math.sin(rig.time * swaySpeed) * sway;
    rig.uniforms.uHeadYaw.value = headYaw;
    rig.uniforms.uHeadPitch.value = rig.pitch;
    rig.uniforms.uBodyYaw.value = headYaw * body;

    const previous = gl.getRenderTarget();
    const alpha = gl.getClearAlpha();
    gl.getClearColor(clearColor);
    gl.setRenderTarget(target);
    gl.setClearColor('#000000', 0);
    gl.clear();
    gl.render(rig.scene, rig.camera);
    gl.setRenderTarget(previous);
    gl.setClearColor(clearColor, alpha);

    const material = square.current.material;
    // standing on the bottom edge: the center is half the square above the bottom of the screen (-1 in clip space)
    material.uniforms.uRect.value = [layout.centerX * 2 - 1, side / size.height - 1, side / size.width, side / size.height];
    material.uniforms.uMap.value = target.texture;
    material.uniforms.uGrid.value = grid;
    material.uniforms.uFade.value = shown;
    material.uniforms.uTime.value += delta;
  });

  return (
    // placed in screen space by the shader, so the camera and culling don't apply; drawn over the scene
    <mesh ref={square} frustumCulled={false} renderOrder={900} visible={false}>
      <planeGeometry args={[2, 2]}/>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={asciiHeadVertex}
        fragmentShader={asciiHeadFragment}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
