import {useEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial} from 'three';
import {prepareStudio} from '@/webgl/Device/studio';
import {contactIconFragment, contactIconVertex} from '@/webgl/shaders/contactIcon';
import {compileInBackground, setWarmupStage, warmUp, warmUpScene} from './compileQueue';

// Stand-ins that are compiled in place of things not in the scene yet. They are kept for the whole visit: a shader
// is freed once no material uses it, and the next real one would be compiled again
let standIns = null;
function getStandIns(bloom) {
  if(!standIns) {
    const scene = new Scene();
    const plane = new PlaneGeometry(2, 2);
    // the contacts icon: the same shaders and settings as webgl/ContactIcon, which mounts only on its page
    scene.add(new Mesh(plane, new ShaderMaterial({
      vertexShader: contactIconVertex,
      fragmentShader: contactIconFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })));
    standIns = {scene, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1)};
  }
  // the bloom passes keep their own materials, so they only need to be in the scene while it compiles
  const bloomMeshes = bloom.passMaterials.map((material) => new Mesh(standIns.scene.children[0].geometry, material));
  standIns.scene.add(...bloomMeshes);
  return {...standIns, done: () => standIns.scene.remove(...bloomMeshes)};
}

// Compiles in idle time what the coming transitions will draw for the first time (see compileQueue.js): the main scene on
// every route change, then once the bloom passes, the contacts icon and the devices' studio reflection
export default function Warmup({pathname, bloom}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    setWarmupStage(gl, scene, camera);
  }, [gl, scene, camera]);

  useEffect(() => {
    warmUpScene();
  }, [pathname]);

  useEffect(() => {
    warmUp(async () => {
      const extra = getStandIns(bloom);
      try {
        await compileInBackground(gl, extra.scene, extra.camera, extra.scene);
      } finally {
        extra.done();
      }
    });
    warmUp(() => prepareStudio(gl));
  }, [gl, bloom]);

  return null;
}
