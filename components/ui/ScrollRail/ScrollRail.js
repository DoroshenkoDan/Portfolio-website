"use client";

import {useLayoutEffect, useRef} from "react";
import styles from "./ScrollRail.module.scss";

export default function ScrollRail({ children, label, className = "" }) {
  const area = useRef(null);
  const track = useRef(null);
  const thumb = useRef(null);

  useLayoutEffect(() => {
    const element = area.current;
    const update = () => {
      const trackHeight = track.current.clientHeight;
      const size = Math.max(trackHeight * (element.clientHeight / element.scrollHeight), 12);
      const max = element.scrollHeight - element.clientHeight;
      thumb.current.style.height = `${size}px`;
      thumb.current.style.transform = `translateY(${max > 0 ? (element.scrollTop / max) * (trackHeight - size) : 0}px)`;
    };

    update();
    element.addEventListener("scroll", update, {passive: true});
    const size = new ResizeObserver(update);
    size.observe(element);
    size.observe(track.current);
    return () => {
      element.removeEventListener("scroll", update);
      size.disconnect();
    };
  }, []);

  return (
    <div className={`${styles.root} ${className}`}>
      <div ref={area} className={styles.area}>
        {children}
      </div>
      <div aria-hidden="true" className={styles.rail}>
        <div ref={track} className={styles.track}>
          <div ref={thumb} className={styles.thumb} />
        </div>
        {label && <span className={styles.label}>{label}</span>}
      </div>
    </div>
  );
}
