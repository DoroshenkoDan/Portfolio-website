"use client";

import {useEffect, useRef} from "react";
import {canScrollInside} from "@/lib/canScrollInside";
import {createWheelSwipe, isSideways} from "@/lib/wheelSwipe";

const WHEEL_GAP = 200;
const SWIPE_MIN = 40;
const KEYS = {ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1};

export default function useStepNavigation(onStep, lockMs) {
  const lockedUntil = useRef(0);

  useEffect(() => {
    const startsSwipe = createWheelSwipe(WHEEL_GAP);
    let queued = 0;
    let touchStart = null;

    const step = (direction) => {
      const now = performance.now();
      if(now < lockedUntil.current) return;
      if(onStep(direction)) lockedUntil.current = now + lockMs;
    };

    const onWheel = (event) => {
      if(event.ctrlKey || isSideways(event)) return;
      const now = performance.now();
      if(startsSwipe(event.deltaY, event.timeStamp)) queued = Math.sign(event.deltaY);
      if(!queued || now < lockedUntil.current) return;
      step(queued);
      queued = 0;
    };

    const onTouchStart = (event) => {
      if(event.touches.length > 1) {
        touchStart = null;
        return;
      }
      const {clientX, clientY} = event.touches[0];
      touchStart = {
        x: clientX,
        y: clientY,
        down: canScrollInside(event.target, 1),
        up: canScrollInside(event.target, -1),
      };
    };

    const onTouchEnd = (event) => {
      if(touchStart === null) return;
      const {clientX, clientY} = event.changedTouches[0];
      const dx = touchStart.x - clientX;
      const dy = touchStart.y - clientY;
      const {down, up} = touchStart;
      touchStart = null;
      if(Math.abs(dy) > SWIPE_MIN && Math.abs(dy) > Math.abs(dx) && !(dy > 0 ? down : up)) step(Math.sign(dy));
    };

    const onKey = (event) => {
      if(KEYS[event.key]) step(KEYS[event.key]);
    };

    window.addEventListener("wheel", onWheel, {passive: true});
    window.addEventListener("touchstart", onTouchStart, {passive: true});
    window.addEventListener("touchend", onTouchEnd, {passive: true});
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [onStep, lockMs]);
}
