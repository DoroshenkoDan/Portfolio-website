const WHEEL_MIN = 2;
const FRAME_MIN = 8;
const FADED = 0.25;
const SPEED_MIN = 0.4;
const RISE = 2;
const STEPS = 2;
const REST = 350;

export function createWheelSwipe(gap) {
  let last = -Infinity;
  let startedAt = -Infinity;
  let sign = 0;
  let peak = 0;
  let low = 0;
  let previous = 0;
  let rises = 0;
  let turns = 0;

  const start = (direction, speed, now) => {
    sign = direction;
    peak = speed;
    low = speed;
    rises = 0;
    turns = 0;
    startedAt = now;
    return true;
  };

  return (deltaY, now) => {
    const pause = now - last;
    last = now;
    if(pause > gap) sign = 0;
    const size = Math.abs(deltaY);
    const direction = Math.sign(deltaY);
    const speed = size / Math.max(FRAME_MIN, Math.min(pause, gap));
    const growing = speed > previous;
    previous = speed;

    if(sign === 0) return size > WHEEL_MIN && start(direction, speed, now);

    const ready = now - startedAt > REST;
    if(direction !== sign) {
      turns = speed >= SPEED_MIN ? turns + 1 : 0;
      return ready && turns >= STEPS && start(direction, speed, now);
    }
    turns = 0;

    if(low <= peak * FADED && speed >= Math.max(low * RISE, SPEED_MIN) && growing) {
      rises += 1;
      return ready && rises >= STEPS && start(direction, speed, now);
    }
    rises = 0;
    if(speed > peak) {
      peak = speed;
      low = speed;
    } else {
      low = Math.min(low, speed);
    }
    return false;
  };
}

export const isSideways = ({ deltaX, deltaY }) => Math.abs(deltaX) > Math.abs(deltaY);
