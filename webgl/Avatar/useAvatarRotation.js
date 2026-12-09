import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {MathUtils} from 'three';
import {getStoryProgress, setAngle} from '@/webgl/sceneStatus';
import {avatarConfig} from './avatarConfig';

// character rotation: the home page story (see webgl/storyConfig.js) sets the angle, a slight sway goes on top
export default function useAvatarRotation(ref) {
  const scrollAngle = useRef(0);
  const time = useRef(0);

  useFrame((_, delta) => {
    const {turns, damping, swayAngle, swaySpeed} = avatarConfig.rotation;
    time.current += delta;
    // ease the angle toward the target so the model doesn't jerk on wheel steps
    const target = getStoryProgress() * turns * Math.PI * 2;
    scrollAngle.current = MathUtils.damp(scrollAngle.current, target, damping, delta);
    const angle = scrollAngle.current;
    ref.current.rotation.y = angle + Math.sin(time.current * swaySpeed) * swayAngle;
    setAngle(MathUtils.radToDeg(angle));
  });
}
