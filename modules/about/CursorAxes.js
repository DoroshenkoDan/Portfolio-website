"use client";

import {useEffect, useRef} from "react";
import styles from "./AboutSection.module.scss";

const START = "0000";
const format = (value) => String(Math.max(0, Math.round(value))).padStart(4, "0");

export default function CursorAxes({ active = true }) {
  const line = useRef(null);
  const x = useRef(null);
  const y = useRef(null);

  useEffect(() => {
    if(!active) return undefined;
    const onMove = (event) => {
      if(!x.current || !y.current) return;
      if(event.pointerType === "touch") return;
      x.current.textContent = format(event.clientX);
      y.current.textContent = format(event.clientY);
    };
    const stop = () => window.removeEventListener("pointermove", onMove);
    const observer = new IntersectionObserver((entries) => {
      if(entries.at(-1).isIntersecting) window.addEventListener("pointermove", onMove, {passive: true});
      else stop();
    });
    observer.observe(line.current);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [active]);

  return (
    <div aria-hidden="true">
      <span ref={line} className={styles.vertical}><span className={styles.axis}>X <span ref={x}>{START}</span></span></span>
      <span className={styles.horizontal}><span className={styles.axis}>Y <span ref={y}>{START}</span></span></span>
    </div>
  );
}
