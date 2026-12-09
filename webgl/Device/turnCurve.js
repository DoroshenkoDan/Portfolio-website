// Turns a list of [seconds, degrees] keyframes into a smooth angle-over-time function.
// Monotone cubic interpolation (Fritsch-Carlson): passes through every keyframe, never overshoots
// or runs backward between them, and starts and ends at zero speed.
export function createTurnCurve(keyframes) {
  const times = keyframes.map(([time]) => time);
  const angles = keyframes.map(([, angle]) => angle);
  const last = keyframes.length - 1;

  // average speed of every segment
  const slopes = times.slice(0, -1).map((time, i) => (angles[i + 1] - angles[i]) / (times[i + 1] - time));

  // speed at every keyframe: zero at both ends, the mean of the neighbours inside
  const speeds = angles.map((_, i) => {
    if(i === 0 || i === last) return 0;
    const [before, after] = [slopes[i - 1], slopes[i]];
    return before * after <= 0 ? 0 : (before + after) / 2;
  });

  // limit the speeds so a slow segment doesn't bulge past its keyframes
  slopes.forEach((slope, i) => {
    if(slope === 0) {
      speeds[i] = 0;
      speeds[i + 1] = 0;
      return;
    }
    const a = speeds[i] / slope;
    const b = speeds[i + 1] / slope;
    const size = a * a + b * b;
    if(size > 9) {
      const factor = 3 / Math.sqrt(size);
      speeds[i] = factor * a * slope;
      speeds[i + 1] = factor * b * slope;
    }
  });

  const duration = times[last];

  // angle in degrees at the given second of the turn
  function angleAt(seconds) {
    if(seconds <= 0) return angles[0];
    if(seconds >= duration) return angles[last];
    let i = 0;
    while(seconds > times[i + 1]) i += 1;
    const span = times[i + 1] - times[i];
    const t = (seconds - times[i]) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * angles[i]
      + (t3 - 2 * t2 + t) * span * speeds[i]
      + (-2 * t3 + 3 * t2) * angles[i + 1]
      + (t3 - t2) * span * speeds[i + 1];
  }

  return {duration, angleAt};
}
