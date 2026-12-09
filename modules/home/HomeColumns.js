"use client";

import {useEffect, useRef} from "react";
import {getSilhouette, setStoryText} from "@/webgl/sceneStatus";
import styles from "./HomeColumns.module.scss";

const MOBILE_QUERY = "(max-width: 767.98px)";
const FADE_IN = 0.18;
const FADE_OUT = 0.22;

const smooth = (value) => {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
};

function figureBand(silhouette, top, bottom) {
  const {left, right, rows, height} = silhouette;
  const from = Math.max(0, Math.floor(top / height * rows));
  const to = Math.min(rows - 1, Math.floor(bottom / height * rows));
  let start = Infinity;
  let end = -Infinity;
  for(let row = from; row <= to; row += 1) {
    if(left[row] < start) start = left[row];
    if(right[row] > end) end = right[row];
  }
  return start < end ? [start, end] : null;
}

export default function HomeColumns({ story }) {
  const root = useRef(null);

  useEffect(() => {
    const layer = root.current;
    const mobile = window.matchMedia(MOBILE_QUERY);
    let lines = [];
    let center = 0;
    let frame = 0;
    let scene = null;

    const measure = () => {
      const style = getComputedStyle(layer);
      const box = layer.getBoundingClientRect();
      center = box.left + box.width / 2;
      const fontSize = parseFloat(style.fontSize);
      const lineHeight = parseFloat(style.lineHeight);
      const inset = (lineHeight - fontSize) / 2;
      lines = [...layer.querySelectorAll("[data-line]")].map((element) => {
        element.style.transform = "";
        const rect = element.getBoundingClientRect();
        return {
          element,
          side: element.dataset.line,
          top: rect.top - box.top + inset,
          bottom: rect.bottom - box.top - inset,
          transform: "",
          opacity: "",
        };
      });
      if(lines.length > 0) {
        const text = lines.at(-1).bottom - lines[0].top;
        layer.style.setProperty("--columns-height", `${Math.ceil(text)}px`);
      }
      scene = null;
      if(mobile.matches && lines.length > 0) {
        const locale = document.documentElement.lang || undefined;
        const first = lines[0].element.getBoundingClientRect();
        const column = lines[0].element.parentElement.getBoundingClientRect();
        scene = {
          text: `${story.left.join("\n")}\n\n${story.right.join("\n")}`.toLocaleUpperCase(locale),
          edge: first.top - box.top,
          center: column.left + column.width / 2 - box.left,
          x: 0,
          top: 0,
          width: column.width,
          fontSize,
          lineHeight,
          viewHeight: window.innerHeight,
          visible: false,
        };
      }
      setStoryText(scene);
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if(layer.getClientRects().length === 0) {
        if(scene) scene.visible = false;
        return;
      }
      const box = layer.getBoundingClientRect();
      const origin = box.top;
      const height = window.innerHeight;
      if(scene) {
        scene.x = box.left + scene.center;
        scene.top = origin + scene.edge;
        scene.viewHeight = height;
        scene.visible = true;
        return;
      }
      const silhouette = getSilhouette();
      for(const line of lines) {
        const top = origin + line.top;
        const bottom = origin + line.bottom;
        if(bottom < -height * 0.1 || top > height * 1.1) continue;
        const opacity = (smooth((height - top) / (height * FADE_IN)) * smooth(bottom / (height * FADE_OUT))).toFixed(3);
        if(opacity !== line.opacity) {
          line.opacity = opacity;
          line.element.style.opacity = opacity;
        }
        let shift = 0;
        const band = silhouette ? figureBand(silhouette, top, bottom) : null;
        if(band && line.side === "left") shift = Math.min(0, band[0] - center);
        if(band && line.side === "right") shift = Math.max(0, band[1] - center);
        const transform = shift ? `translateX(${shift.toFixed(1)}px)` : "";
        if(transform !== line.transform) {
          line.transform = transform;
          line.element.style.transform = transform;
        }
      }
    };

    const resize = new ResizeObserver(() => {
      if(layer.getClientRects().length > 0) measure();
    });
    resize.observe(layer);
    frame = requestAnimationFrame(tick);
    document.fonts?.ready.then(() => { if(layer.getClientRects().length > 0) measure(); });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      setStoryText(null);
    };
  }, [story]);

  return (
    <div ref={root} className={styles.columns}>
      <div className={styles.srOnly}>
        <p>{story.left.join(" ")}</p>
        <p>{story.right.join(" ")}</p>
      </div>
      {["left", "right"].map((side) => (
        <div key={side} aria-hidden="true" className={styles.column} data-side={side}>
          {story[side].map((text) => (
            <p key={text} data-line={side} className={styles.line}>{text}</p>
          ))}
        </div>
      ))}
    </div>
  );
}
