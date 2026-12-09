import {Vector3} from "three";

const RADIANS = Math.PI / 180;
const EARTH_RADIUS_KM = 6371;

export function latLonToVector3(lat, lon, radius = 1) {
  const polar = (90 - lat) * RADIANS;
  const azimuth = (lon + 180) * RADIANS;
  return new Vector3(
    -radius * Math.sin(polar) * Math.cos(azimuth),
    radius * Math.cos(polar),
    radius * Math.sin(polar) * Math.sin(azimuth),
  );
}

const PEAK_LIFT_ANGLE = Math.PI / 3;
const FAR_LIFT_SHARE = 0.3;

function liftForAngle(angle, lift) {
  if(angle <= PEAK_LIFT_ANGLE) return lift * (angle / PEAK_LIFT_ANGLE);
  const far = (angle - PEAK_LIFT_ANGLE) / (Math.PI - PEAK_LIFT_ANGLE);
  return lift * (1 - (1 - FAR_LIFT_SHARE) * far);
}

function slerp(start, end, angle, t) {
  if(angle < 1e-6) return start.clone();
  const sinAngle = Math.sin(angle);
  const a = Math.sin((1 - t) * angle) / sinAngle;
  const b = Math.sin(t * angle) / sinAngle;
  return start.clone().multiplyScalar(a).addScaledVector(end, b);
}

export function arcPoints(from, to, radius, {segments = 96, lift = 0.2, fromHeight = 0, toHeight = 0} = {}) {
  const start = latLonToVector3(from.lat, from.lon);
  const end = latLonToVector3(to.lat, to.lon);
  const angle = start.angleTo(end);
  const arcLift = liftForAngle(angle, lift);
  return Array.from({length: segments + 1}, (_, index) => {
    const t = index / segments;
    const base = radius + fromHeight + (toHeight - fromHeight) * t;
    const height = 1 + Math.sin(Math.PI * t) * arcLift;
    return slerp(start, end, angle, t).multiplyScalar(base * height);
  });
}

export function midpoint(from, to) {
  const sum = latLonToVector3(from.lat, from.lon).add(latLonToVector3(to.lat, to.lon));
  if(sum.lengthSq() < 1e-8) return {lat: from.lat, lon: from.lon};
  sum.normalize();
  const lat = 90 - Math.acos(sum.y) / RADIANS;
  const lon = Math.atan2(sum.z, -sum.x) / RADIANS - 180;
  return {lat, lon: ((lon + 540) % 360) - 180};
}

export function distanceKm(from, to) {
  const dLat = (to.lat - from.lat) * RADIANS;
  const dLon = (to.lon - from.lon) * RADIANS;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(from.lat * RADIANS) * Math.cos(to.lat * RADIANS) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}
