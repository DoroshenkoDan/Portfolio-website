"use client";

import {useEffect, useRef} from "react";

const WHEEL_GAP = 200;
const SWIPE_MIN = 40;
const KEYS = {ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1};

export default function useStepNavigation(onStep, lockMs) {
  const lockedUntil = useRef(0);

  useEffect(() => {
    let lastWheel = 0;
    let touchStart = null;

    const step = (direction) => {
      const now = performance.now();
      if(now < lockedUntil.current) return;
      if(onStep(direction)) lockedUntil.current = now + lockMs;
    };

    const onWheel = (event) => {
      const now = performance.now();
      const fresh = now - lastWheel > WHEEL_GAP;
      lastWheel = now;
      if(fresh && Math.abs(event.deltaY) > 2) step(Math.sign(event.deltaY));
    };

    const onTouchStart = (event) => {
      const {clientX, clientY} = event.touches[0];
      touchStart = {x: clientX, y: clientY};
    };

    const onTouchEnd = (event) => {
      if(touchStart === null) return;
      const {clientX, clientY} = event.changedTouches[0];
      const dx = touchStart.x - clientX;
      const dy = touchStart.y - clientY;
      touchStart = null;
      if(Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) step(Math.sign(dx));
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
