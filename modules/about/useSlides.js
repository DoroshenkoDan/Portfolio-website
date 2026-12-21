"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {setAboutSlider} from "@/lib/aboutSlider";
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

  useEffect(() => setAboutSlide(index), [index]);

  useEffect(() => {
    const html = document.documentElement;
    let lastWheel = 0;
    let held = false;
    let touch = null;

    const live = () => root.current.getClientRects().length > 0 && !("pageCovered" in html.dataset) && !("intro" in html.dataset);
    const slide = () => root.current.children[current.current];
    const step = (direction) => {
      if(live() && performance.now() >= lockedUntil.current) show(current.current + direction);
    };

    const onWheel = (event) => {
      const now = performance.now();
      const fresh = now - lastWheel > WHEEL_GAP;
      lastWheel = now;
      if(fresh) held = false;
      if(live() && (held || now < lockedUntil.current)) {
        held = true;
        event.preventDefault();
        return;
      }
      if(!fresh) return;
      if(Math.abs(event.deltaY) <= 2) return;
      const direction = Math.sign(event.deltaY);
      if(canScroll(slide(), direction)) return;
      step(direction);
      held = performance.now() < lockedUntil.current;
    };

    const onTouchStart = (event) => {
      const {clientX, clientY} = event.touches[0];
      touch = {x: clientX, y: clientY, down: canScroll(slide(), 1), up: canScroll(slide(), -1)};
    };
    const onTouchEnd = (event) => {
      if(!touch) return;
      const {x, y, down, up} = touch;
      touch = null;
      const dx = x - event.changedTouches[0].clientX;
      const dy = y - event.changedTouches[0].clientY;
      if(Math.abs(dx) > Math.abs(dy)) {
        if(Math.abs(dx) > SWIPE_MIN) step(Math.sign(dx));
      } else if(Math.abs(dy) > SWIPE_MIN && !(dy > 0 ? down : up)) {
        step(Math.sign(dy));
      }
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

    setAboutSlider({first: () => show(0)});
    window.addEventListener("wheel", onWheel, {passive: false});
    window.addEventListener("touchstart", onTouchStart, {passive: true});
    window.addEventListener("touchend", onTouchEnd, {passive: true});
    window.addEventListener("keydown", onKey);
    return () => {
      setAboutSlider(null);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  return {root, index, show};
}
