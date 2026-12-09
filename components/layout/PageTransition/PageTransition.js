"use client";

import {useEffect} from "react";
import {usePathname, useRouter} from "next/navigation";
import {stripLocale} from "@/lib/i18n/config";
import {setPageTransition} from "@/webgl/sceneStatus";
import {storyConfig} from "@/webgl/storyConfig";

const ONE_PAGE = ["/", "/about"];
const ARRIVAL_TIMEOUT = 4000;
const UNCOVER = 0.55;

const ease = (value) => (value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2);
const localeOf = (path) => path.split("/")[1];

let frame = 0;
let busy = false;
let arrival = null;

export default function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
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

    const nextFrames = () => new Promise((done) => {
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(done); });
    });

    const onClick = async (event) => {
      if(busy || event.defaultPrevented || event.button !== 0) return;
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href]");
      if(!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      const from = window.location.pathname;
      if(url.origin !== window.location.origin || url.pathname === from) return;
      const samePage = localeOf(url.pathname) === localeOf(from)
        && ONE_PAGE.includes(stripLocale(url.pathname))
        && ONE_PAGE.includes(stripLocale(from));
      if(samePage) return;

      event.preventDefault();
      busy = true;
      document.documentElement.dataset.pageCovered = "";
      const {fill, clear} = storyConfig.transition;
      await tween(fill, (value) => setPageTransition(true, value, 0));
      const arrived = new Promise((done) => {
        arrival = {path: url.pathname, done};
        setTimeout(done, ARRIVAL_TIMEOUT);
      });
      router.push(url.pathname + url.search + url.hash);
      await arrived;
      arrival = null;
      await nextFrames();
      await tween(clear, (value) => {
        setPageTransition(true, 1, value);
        if(value >= UNCOVER) delete document.documentElement.dataset.pageCovered;
      });
      setPageTransition(false, 0, 0);
      busy = false;
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if(busy) return;
      cancelAnimationFrame(frame);
      setPageTransition(false, 0, 0);
      delete document.documentElement.dataset.pageCovered;
    };
  }, [router]);

  useEffect(() => {
    if(arrival && pathname === arrival.path) arrival.done();
  }, [pathname]);

  return null;
}
