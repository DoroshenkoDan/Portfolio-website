"use client";

import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import usePageEdges from "@/hooks/usePageEdges";
import {createWheelSwipe, isSideways} from "@/lib/wheelSwipe";
import {setAboutSlide} from "@/webgl/sceneStatus";

const LOCK = 700;
const WHEEL_GAP = 200;
const SWIPE_MIN = 40;
const SCROLL_MIN = 24;
const ARROW_SCROLL = 120;
const PAGE_SCROLL = 0.7;
const KEYS = {ArrowDown: 1, PageDown: 1, " ": 1, ArrowUp: -1, PageUp: -1};

const canScroll = (slide, direction) => (direction > 0
  ? slide.scrollTop + slide.clientHeight < slide.scrollHeight - SCROLL_MIN
  : slide.scrollTop > SCROLL_MIN);

export default function useSlides(total) {
  const root = useRef(null);
  const [index, setIndex] = useState(0);
  const current = useRef(0);
  const lockedUntil = useRef(0);

  const show = useCallback((next) => {
    if(next === current.current || next < 0 || next >= total) return;
    const slide = root.current.children[next];
    slide.scrollTop = 0;
    current.current = next;
    lockedUntil.current = performance.now() + LOCK;
    setIndex(next);
  }, [total]);

  const edges = useMemo(() => {
    const at = (position, direction) => current.current === position
      && performance.now() >= lockedUntil.current
      && !canScroll(root.current.children[position], direction);
    return {
      atStart: () => at(0, -1),
      atEnd: () => at(total - 1, 1),
      enter(side) {
        const next = side === "end" ? total - 1 : 0;
        const slide = root.current.children[next];
        show(next);
        slide.scrollTop = side === "end" ? slide.scrollHeight : 0;
      },
    };
  }, [show, total]);

  usePageEdges(edges);

  useEffect(() => setAboutSlide(index), [index]);

  useEffect(() => {
    const html = document.documentElement;
    const startsSwipe = createWheelSwipe(WHEEL_GAP);
    let queued = 0;
    let scrolling = false;
    let touch = null;

    const live = () => root.current.getClientRects().length > 0 && !("pageCovered" in html.dataset) && !("intro" in html.dataset);
    const slide = () => root.current.children[current.current];
    const step = (direction) => {
      if(live() && performance.now() >= lockedUntil.current) show(current.current + direction);
    };

    const onWheel = (event) => {
      if(event.ctrlKey || isSideways(event)) return;
      const now = performance.now();
      if(startsSwipe(event.deltaY, event.timeStamp)) {
        queued = Math.sign(event.deltaY);
        scrolling = false;
      }
      if(!live()) return;
      if(queued && now >= lockedUntil.current) {
        scrolling = canScroll(slide(), queued);
        if(!scrolling) step(queued);
        queued = 0;
      }
      if(!scrolling) event.preventDefault();
    };

    const onTouchStart = (event) => {
      if(event.touches.length > 1) {
        touch = null;
        return;
      }
      const {clientX, clientY} = event.touches[0];
      touch = {x: clientX, y: clientY, down: canScroll(slide(), 1), up: canScroll(slide(), -1)};
    };
    const onTouchEnd = (event) => {
      if(!touch) return;
      const {x, y, down, up} = touch;
      touch = null;
      const dx = x - event.changedTouches[0].clientX;
      const dy = y - event.changedTouches[0].clientY;
      if(Math.abs(dy) > SWIPE_MIN && Math.abs(dy) > Math.abs(dx) && !(dy > 0 ? down : up)) step(Math.sign(dy));
    };

    const onKey = (event) => {
      if(event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if(event.key === " " && event.target.closest?.("a, button, input, textarea")) return;
      const direction = KEYS[event.key];
      if(!direction || !live()) return;
      if(canScroll(slide(), direction)) {
        event.preventDefault();
        const distance = event.key.startsWith("Arrow") ? ARROW_SCROLL : slide().clientHeight * PAGE_SCROLL;
        slide().scrollBy({top: direction * distance, behavior: "smooth"});
      } else {
        step(direction);
      }
    };

    window.addEventListener("wheel", onWheel, {passive: false});
    window.addEventListener("touchstart", onTouchStart, {passive: true});
    window.addEventListener("touchend", onTouchEnd, {passive: true});
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  return {root, index, show};
}
