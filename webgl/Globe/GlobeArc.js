import {useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Line} from '@react-three/drei';
import {Color} from 'three';
import {arcPoints} from '@/lib/geo';
import {globeConfig} from './globeConfig';

// the route from the visitor's tower top to the home tower top: a faint line,
// and a short bright signal that runs along it
export default function GlobeArc({from, to}) {
  const signal = useRef();
  const {radius, arcLift, color, markers} = globeConfig;
  const points = useMemo(
    () => arcPoints(from, to, radius, {lift: arcLift, fromHeight: markers.visitorHeight, toHeight: markers.homeHeight}),
    [from, to, radius, arcLift, markers.visitorHeight, markers.homeHeight],
  );
  // the arc length, so the signal is a fixed share of it whatever the distance
  const length = useMemo(
    () => points.reduce((sum, point, index) => (index ? sum + point.distanceTo(points[index - 1]) : 0), 0),
    [points],
  );
  const glow = useMemo(() => new Color(color).multiplyScalar(globeConfig.signalGlow), [color]);

  useFrame(({clock}) => {
    const {signalTime, signalPause} = globeConfig;
    const cycle = clock.elapsedTime % (signalTime + signalPause);
    const t = Math.min(cycle / signalTime, 1);
    // the dash starts just before the visitor's end and leaves past home, then waits for the next run
    signal.current.material.dashOffset = -t * length * 1.3 + length * 0.15;
    signal.current.visible = cycle < signalTime;
  });

  return (
    <>
      <Line points={points} color={color} lineWidth={1.5} transparent opacity={0.45}/>
      <Line
        ref={signal}
        points={points}
        color={glow}
        toneMapped={false}
        lineWidth={2}
        dashed
        dashSize={length * 0.15}
        gapSize={length * 2}
      />
    </>
  );
}
