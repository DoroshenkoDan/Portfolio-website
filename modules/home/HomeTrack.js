"use client";

import {useEffect, useRef} from "react";
import {usePathname} from "next/navigation";
import {getAboutSlider} from "@/lib/aboutSlider";
import {setHomeNavigator} from "@/lib/homeNavigator";
import {setStoryProgress, setTransition} from "@/webgl/sceneStatus";
import {storyConfig} from "@/webgl/storyConfig";
import styles from "./HomePage.module.scss";

const LOCKED_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "]);
const NEXT_KEYS = new Set(["ArrowDown", "PageDown", "End", " "]);
const PUSH = 60;
const UNCOVER = 0.55;
const PUSH_RELEASE = 500;

const ease = (value) => (value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2);

export default function HomeTrack({ start, homeHref, aboutHref, children }) {
  const track = useRef(null);
  const control = useRef(null);
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const page = track.current.parentElement;
    let mode = start === "about" ? "about" : "home";
    let moving = false;
    let frame = 0;
    let push = 0;
    let touchY = null;
    let covering = false;

    const active = () => page.isConnected && page.getClientRects().length > 0;
    const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
    const atBottom = () => window.scrollY >= maxScroll() - 2;

    const show = (flood, reveal) => {
      setTransition(flood, reveal);
      const hud = mode === "home" ? 1 - flood : 0;
      root.style.setProperty("--home-hud", hud.toFixed(3));
      if(hud === 0) root.dataset.hudHidden = "";
      else delete root.dataset.hudHidden;
    };

    const progress = () => {
      const max = maxScroll();
      setStoryProgress(mode === "about" ? 1 : max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };

    const switchTo = (next) => {
      mode = next;
      page.dataset.mode = next;
      if(next === "about") getAboutSlider()?.first();
      const href = next === "about" ? aboutHref : homeHref;
      if(window.location.pathname !== href) window.history.replaceState(null, "", href);
      window.scrollTo({top: 0, behavior: "instant"});
      progress();
    };

    const block = (event) => {
      if(event.type !== "keydown" || LOCKED_KEYS.has(event.key)) event.preventDefault();
    };

    const lock = (on) => {
      root.style.overflow = on ? "hidden" : "";
      const method = on ? "addEventListener" : "removeEventListener";
      window[method]("wheel", block, {passive: false});
      window[method]("touchmove", block, {passive: false});
      window[method]("keydown", block);
    };

    const tween = (seconds, step) => new Promise((done) => {
      const begin = performance.now();
      const tick = (now) => {
        const value = Math.min(1, (now - begin) / (seconds * 1000));
        step(ease(value));
        if(value < 1) frame = requestAnimationFrame(tick);
        else done();
      };
      frame = requestAnimationFrame(tick);
    });

    // the page shows again only once the symbols have cleared from most of the screen
    const uncover = (value, step) => {
      step();
      if(value >= UNCOVER && covering) {
        covering = false;
        delete root.dataset.pageCovered;
      }
    };

    const go = async (target) => {
      if(moving || target === mode) return;
      moving = true;
      push = 0;
      lock(true);
      root.dataset.pageCovered = "";
      covering = true;
      const {fill, clear} = storyConfig.transition;
      if(target === "about") {
        await tween(fill, (value) => show(value, 0));
        switchTo("about");
        await tween(clear, (value) => uncover(value, () => show(1, value)));
      } else {
        await tween(fill, (value) => show(1, 1 - value));
        switchTo("home");
        await tween(clear, (value) => uncover(value, () => show(1 - value, 0)));
      }
      lock(false);
      moving = false;
    };

    let idle = 0;

    const nudge = (amount) => {
      if(moving || mode !== "home" || !active()) return;
      clearTimeout(idle);
      push = amount > 0 && atBottom() ? push + amount : 0;
      if(push >= PUSH) go("about");
      else if(push > 0) idle = setTimeout(() => { push = 0; }, PUSH_RELEASE);
    };

    const onWheel = (event) => nudge(event.deltaY);
    const onTouchStart = (event) => { touchY = event.touches[0].clientY; };
    const onTouchMove = (event) => {
      if(touchY === null) return;
      const y = event.touches[0].clientY;
      nudge(touchY - y);
      touchY = y;
    };
    const onTouchEnd = () => { touchY = null; };
    const onKey = (event) => {
      if(NEXT_KEYS.has(event.key)) nudge(PUSH);
    };
    const onScroll = () => {
      if(moving || !active()) return;
      progress();
    };

    control.current = {go, mode: () => mode};

    setHomeNavigator((key) => {
      if(key === "about") {
        if(mode === "about") getAboutSlider()?.first();
        else go("about");
      } else if(mode === "home") {
        window.scrollTo({top: 0, behavior: "smooth"});
      } else {
        go("home");
      }
    });

    page.dataset.mode = mode;
    show(mode === "about" ? 1 : 0, mode === "about" ? 1 : 0);
    if(mode === "about") {
      const toTop = () => window.scrollTo({top: 0, behavior: "instant"});
      toTop();
      requestAnimationFrame(toTop);
    }
    const href = mode === "about" ? aboutHref : homeHref;
    if(window.location.pathname !== href) window.history.replaceState(null, "", href);
    progress();

    window.addEventListener("scroll", onScroll, {passive: true});
    window.addEventListener("resize", progress);
    window.addEventListener("wheel", onWheel, {passive: true});
    window.addEventListener("touchstart", onTouchStart, {passive: true});
    window.addEventListener("touchmove", onTouchMove, {passive: true});
    window.addEventListener("touchend", onTouchEnd, {passive: true});
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", progress);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      lock(false);
      if(covering) delete root.dataset.pageCovered;
      control.current = null;
      setHomeNavigator(null);
      setStoryProgress(0);
      setTransition(0, 0);
      root.style.removeProperty("--home-hud");
      delete root.dataset.hudHidden;
    };
  }, [start, homeHref, aboutHref]);

  useEffect(() => {
    const current = control.current;
    if(!current) return;
    const wanted = pathname === aboutHref ? "about" : pathname === homeHref ? "home" : null;
    if(wanted && wanted !== current.mode()) current.go(wanted);
  }, [pathname, homeHref, aboutHref]);

  return <div ref={track} className={styles.track}>{children}</div>;
}
