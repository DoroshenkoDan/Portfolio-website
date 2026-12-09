import {useEffect, useMemo} from 'react';
import {useLoader} from '@react-three/fiber';
import {Line} from '@react-three/drei';
import {BufferAttribute, BufferGeometry, Color, FileLoader} from 'three';
import {latLonToVector3} from '@/lib/geo';
import {globeConfig} from './globeConfig';

// just above the surface fill, so the lines never sink into it
const LIFT = 1.002;
const HIGHLIGHT_LIFT = 1.003;

// longest piece of a line between two points, in radians on the sphere (about 2°)
const MAX_STEP = 0.035;

// a polyline stored as [lon, lat, lon, lat, ...] turned into points on the sphere;
// long straight pieces (like the 49th parallel border) are split so they follow the surface
// instead of cutting through the inside of the globe
function polylinePoints(line, radius) {
  const points = [];
  let previous = null;
  for(let i = 0; i < line.length; i += 2) {
    const point = latLonToVector3(line[i + 1], line[i]);
    if(previous) {
      const steps = Math.ceil(previous.angleTo(point) / MAX_STEP);
      for(let step = 1; step < steps; step++) {
        points.push(previous.clone().lerp(point, step / steps).normalize().multiplyScalar(radius));
      }
    }
    points.push(point.clone().multiplyScalar(radius));
    previous = point;
  }
  return points;
}

// every polyline split into separate segments, so all borders draw in one call
function segmentsGeometry(lines, radius) {
  const polylines = lines.map((line) => polylinePoints(line, radius));
  const count = polylines.reduce((sum, points) => sum + points.length - 1, 0);
  const positions = new Float32Array(count * 6);
  let offset = 0;
  polylines.forEach((points) => {
    for(let i = 1; i < points.length; i++) {
      points[i - 1].toArray(positions, offset);
      points[i].toArray(positions, offset + 3);
      offset += 6;
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  return geometry;
}

// all country borders and coastlines, plus brighter outlines around home and the visitor's country
export default function GlobeBorders({home, visitorCountry}) {
  const data = useLoader(FileLoader, globeConfig.borders, (loader) => loader.setResponseType('json'));
  const radius = globeConfig.radius;

  const geometry = useMemo(() => segmentsGeometry(data.lines, radius * LIFT), [data, radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const highlights = useMemo(() => {
    const {color, homeGlow, homeWidth, visitorGlow, visitorWidth} = globeConfig;
    const outline = (code, glow, width) => (data.outlines[code] ?? []).map((ring, index) => ({
      key: `${code}-${index}`,
      points: polylinePoints(ring, radius * HIGHLIGHT_LIFT),
      color: new Color(color).multiplyScalar(glow),
      width,
    }));
    const list = outline(home, homeGlow, homeWidth);
    if(visitorCountry && visitorCountry !== home) list.push(...outline(visitorCountry, visitorGlow, visitorWidth));
    return list;
  }, [data, radius, home, visitorCountry]);

  return (
    <>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial color={globeConfig.color} transparent opacity={globeConfig.borderOpacity} depthWrite={false}/>
      </lineSegments>
      {highlights.map(({key, points, color, width}) => (
        <Line key={key} points={points} color={color} lineWidth={width} toneMapped={false}/>
      ))}
    </>
  );
}
