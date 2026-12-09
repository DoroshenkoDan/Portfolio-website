import {useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {Html, Line} from '@react-three/drei';
import {Color, Vector3} from 'three';
import {latLonToVector3} from '@/lib/geo';
import {getPageTransition} from '@/webgl/sceneStatus';
import {globeConfig} from './globeConfig';
import styles from './GlobeMarkers.module.scss';

const world = new Vector3();
const center = new Vector3();
const outward = new Vector3();
const toCamera = new Vector3();

const glowColor = (glow) => new Color(globeConfig.color).multiplyScalar(glow);

// a label is shown only while its point is on the side of the globe that faces the camera, and never during
// a move between pages: it is page markup over the canvas, so the symbol flood would not cover it
function Label({anchor, lines, side}) {
  const label = useRef();
  // drei puts Html into the element that receives the canvas events, here the whole page body,
  // so the label would scroll with the page; the canvas container stays pinned like the globe itself
  const container = useThree((state) => state.gl.domElement.parentNode);
  const portal = useMemo(() => ({current: container}), [container]);

  useFrame(({camera}) => {
    if(!anchor.current || !label.current) return;
    anchor.current.getWorldPosition(world);
    anchor.current.parent.getWorldPosition(center);
    outward.subVectors(world, center);
    toCamera.subVectors(camera.position, world);
    const facing = outward.dot(toCamera) > 0;
    label.current.dataset.hidden = facing && !getPageTransition().active ? 'false' : 'true';
  });

  return (
    <Html portal={portal} zIndexRange={[1, 0]} className={styles.anchor}>
      <div ref={label} data-side={side} data-hidden="true" className={styles.label}>
        {lines.map((line) => <span key={line}>{line}</span>)}
      </div>
    </Html>
  );
}

// a thin mast that rises straight out of the surface, with a small glowing dot on top; the label hangs at the top
function Tower({place, height, glow, lines, side}) {
  const top = useRef();
  const {radius} = globeConfig;
  const {dotSize, lineWidth} = globeConfig.markers;
  const color = useMemo(() => glowColor(glow), [glow]);
  const {base, tip} = useMemo(() => ({
    base: latLonToVector3(place.lat, place.lon, radius),
    tip: latLonToVector3(place.lat, place.lon, radius + height),
  }), [place.lat, place.lon, radius, height]);

  return (
    <>
      <Line points={[base, tip]} color={color} lineWidth={lineWidth} toneMapped={false}/>
      <group ref={top} position={tip}>
        <mesh>
          <sphereGeometry args={[dotSize, 12, 8]}/>
          <meshBasicMaterial color={color} toneMapped={false}/>
        </mesh>
        <Label anchor={top} lines={lines} side={side}/>
      </group>
    </>
  );
}

const shortLon = (value) => ((value + 540) % 360) - 180;

// Towers for home and the visitor, with their labels.
// - far apart: a tall tower at home and a shorter one at the visitor, labels pushed to opposite sides
// - the same city: one tower with a shared label
export default function GlobeMarkers({home, visitor, local}) {
  const {homeHeight, visitorHeight, homeGlow, visitorGlow} = globeConfig.markers;
  const you = visitor?.country ? `YOU · ${visitor.country}` : 'YOU';
  const me = `ME · ${home.city.toUpperCase()}`;

  if(!visitor || local) {
    // a visitor known by IP is really nearby; one known only by time zone could be anywhere in the country
    const lines = !visitor ? [me] : visitor.source === 'ip' ? [`YOU AND ${me}`] : [me, you];
    return <Tower place={home} height={homeHeight} glow={homeGlow} lines={lines} side="right"/>;
  }

  // the label of whoever is further west goes to the left, so close points never share a side
  const visitorSide = shortLon(visitor.lon - home.lon) < 0 ? 'left' : 'right';
  const homeSide = visitorSide === 'left' ? 'right' : 'left';

  return (
    <>
      <Tower place={home} height={homeHeight} glow={homeGlow} lines={[me]} side={homeSide}/>
      <Tower place={visitor} height={visitorHeight} glow={visitorGlow} lines={[you]} side={visitorSide}/>
    </>
  );
}
