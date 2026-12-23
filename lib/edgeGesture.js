import {createWheelSwipe} from "./wheelSwipe.js";

const WHEEL_MIN = 2;
const AXIS_MIN = 10;
const STEADY_MIN = 50;
const STEADY_STEPS = 3;
const FOLLOW = 18;
const NONE = {start: false, end: false};

export function createEdgeGesture({ wheelFull, touchFull, wheelGap, wheelIdle, idle, retreat }) {
  const startsSwipe = createWheelSwipe(wheelGap);
  let armed = NONE;
  let lane = 0;
  let amount = 0;
  let shown = 0;
  let lastWheel = -Infinity;
  let lastDelta = 0;
  let steady = 0;
  let lastInput = -Infinity;
  let rest = idle;
  let swallow = false;
  let touch = null;

  const allows = (sign) => (sign > 0 ? armed.end : armed.start);

  const begin = (edges) => {
    swallow = false;
    armed = edges;
    if(amount === 0) lane = 0;
  };

  const keepsTurning = (deltaY, edges) => {
    const atEdge = deltaY > 0 ? edges.end : edges.start;
    const even = Math.abs(deltaY) >= STEADY_MIN && deltaY * Math.sign(lastDelta) >= Math.abs(lastDelta);
    steady = atEdge && even ? steady + 1 : 0;
    return steady >= STEADY_STEPS;
  };

  const push = (share, now) => {
    const sign = Math.sign(share);
    if(lane === 0) {
      if(!sign) return false;
      if(!allows(sign)) {
        armed = NONE;
        return false;
      }
      lane = sign;
    }
    amount = Math.min(1, Math.max(0, amount + share * lane));
    lastInput = now;
    return true;
  };

  return {
    wheel(deltaY, stamp, edges, now = stamp) {
      const starts = startsSwipe(deltaY, stamp);
      const fresh = starts || stamp - lastWheel > wheelGap;
      lastWheel = stamp;
      if(fresh) {
        begin(edges);
        steady = 0;
        lastDelta = 0;
      }
      if(swallow) return true;
      if(lane === 0 && !fresh && keepsTurning(deltaY, edges)) armed = edges;
      lastDelta = deltaY;
      if(Math.abs(deltaY) <= WHEEL_MIN) return lane !== 0;
      rest = wheelIdle;
      return push(deltaY / wheelFull, now);
    },

    touchStart(edges) {
      begin(edges);
      touch = {axis: null, x: 0, y: 0, used: false};
    },

    touchMove(dx, dy, viewHeight, now) {
      if(!touch) return false;
      if(swallow) return true;
      if(touch.axis === "x") return false;
      const full = viewHeight * touchFull;
      if(touch.axis === null) {
        touch.x += dx;
        touch.y += dy;
        const vertical = Math.abs(touch.y) > Math.abs(touch.x);
        if(Math.hypot(touch.x, touch.y) < AXIS_MIN) return vertical && (lane !== 0 || allows(Math.sign(touch.y)));
        touch.axis = vertical ? "y" : "x";
        if(!vertical) return false;
        touch.used = push(touch.y / full, now);
        return touch.used;
      }
      const used = push(dy / full, now);
      touch.used ||= used;
      return used;
    },

    touchEnd(now) {
      const used = swallow || Boolean(touch?.used);
      if(touch) {
        lastInput = now;
        rest = idle;
      }
      touch = null;
      return used;
    },

    tick(delta, now) {
      if(!touch && now - lastInput > rest) amount = Math.max(0, amount - delta * 1000 / retreat);
      shown += (amount - shown) * (1 - Math.exp(-FOLLOW * delta));
      if(Math.abs(amount - shown) < 0.001) shown = amount;
      return {direction: amount > 0 || shown > 0 ? lane : 0, value: shown, full: amount >= 1};
    },

    reset() {
      armed = NONE;
      lane = 0;
      amount = 0;
      shown = 0;
      swallow = true;
    },
  };
}
