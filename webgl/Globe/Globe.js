import {useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {useTexture} from '@react-three/drei';
import {AdditiveBlending, Color, MathUtils} from 'three';
import {home} from '@/data/contacts';
import useMediaQuery from '@/hooks/useMediaQuery';
import useVisitor from '@/hooks/useVisitor';
import {distanceKm, midpoint} from '@/lib/geo';
import {globeFragment, globeVertex} from '@/webgl/shaders/globe';
import GlobeArc from './GlobeArc';
import GlobeBorders from './GlobeBorders';
import GlobeMarkers from './GlobeMarkers';
import {globeConfig} from './globeConfig';

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = '(max-width: 767.98px)';
const RADIANS = Math.PI / 180;

// the turn around the vertical axis that brings this longitude to the front, facing the camera
const facing = (lon) => -(lon + 90) * RADIANS;

// The contacts page globe: country borders over a faint land fill, markers for home and the visitor
// and a signal arc between them.
export default function Globe() {
  const mobile = useMediaQuery(MOBILE_QUERY);
  const viewport = useThree((state) => state.viewport);

  // on phones the globe sits under the contact terminal, centered, at a fixed share of the screen;
  // the scene keeps one radius everywhere, so the arc, borders and towers keep their proportions
  const layout = useMemo(() => {
    if(!mobile) return {position: globeConfig.position, scale: 1};
    const {centerY, width, height} = globeConfig.mobile;
    const diameter = Math.min(width * viewport.width, height * viewport.height);
    return {
      position: [0, (0.5 - centerY) * viewport.height, 0],
      scale: diameter / 2 / globeConfig.radius,
    };
  }, [mobile, viewport.width, viewport.height]);

  return <GlobeScene layout={layout}/>;
}

function GlobeScene({layout}) {
  const land = useTexture(globeConfig.landMask);
  const visitor = useVisitor();
  const spin = useRef();
  const tilt = useRef();
  const time = useRef(0);

  const local = !visitor || distanceKm(visitor, home) < globeConfig.localKm;

  // the globe faces the middle between home and the visitor, so both stay on the visible side
  const center = useMemo(() => (local ? {lat: home.lat, lon: home.lon} : midpoint(visitor, home)), [local, visitor]);

  const material = useMemo(() => ({
    uniforms: {
      uLand: {value: land},
      uColor: {value: new Color(globeConfig.color)},
      uLandFill: {value: globeConfig.landFill},
      uSeaFill: {value: globeConfig.seaFill},
      uRimGlow: {value: globeConfig.rimGlow},
      uGridStep: {value: globeConfig.gridStep},
      uGridGlow: {value: globeConfig.gridGlow},
    },
  }), [land]);

  useFrame(({pointer, camera}, delta) => {
    time.current += delta;
    const {swayAngle, swaySpeed, pointerTurn, tilt: northTilt} = globeConfig;
    const [x, y, z] = layout.position;
    const sway = Math.sin(time.current * swaySpeed) * swayAngle;
    // the globe stands off to the side, so the camera sees it at an angle: the chosen point turns toward
    // the camera itself, not straight along +z, or it would look shifted away from the middle of the disc
    const viewYaw = Math.atan2(camera.position.x - x, camera.position.z - z);
    const viewPitch = Math.atan2(y - camera.position.y, camera.position.z - z);
    const targetY = facing(center.lon) + viewYaw + sway + pointer.x * pointerTurn;
    const targetX = center.lat * RADIANS * 0.6 + northTilt + viewPitch - pointer.y * pointerTurn;
    // eases toward the target, so a new visitor position turns the globe smoothly instead of jumping
    const ease = 1 - Math.exp(-delta * 2.5);
    spin.current.rotation.y = MathUtils.lerp(spin.current.rotation.y, targetY, ease);
    tilt.current.rotation.x = MathUtils.lerp(tilt.current.rotation.x, targetX, ease);
  });

  return (
    <group position={layout.position} scale={layout.scale}>
      <group ref={tilt}>
        <group ref={spin}>
          {/* the dark body of the globe: it covers the background behind the globe,
              and fills the depth, so the arc and markers hide behind the globe */}
          <mesh renderOrder={0}>
            <sphereGeometry args={[globeConfig.radius * 0.99, 48, 24]}/>
            <meshBasicMaterial color={globeConfig.body} transparent opacity={globeConfig.bodyOpacity}/>
          </mesh>
          <mesh renderOrder={1}>
            <sphereGeometry args={[globeConfig.radius, 96, 48]}/>
            <shaderMaterial
              args={[material]}
              vertexShader={globeVertex}
              fragmentShader={globeFragment}
              transparent
              depthWrite={false}
              blending={AdditiveBlending}
            />
          </mesh>
          <GlobeBorders home={home.country} visitorCountry={visitor?.country ?? null}/>
          <GlobeMarkers home={home} visitor={visitor} local={Boolean(visitor) && local}/>
          {!local && <GlobeArc from={visitor} to={home}/>}
        </group>
      </group>
    </group>
  );
}
