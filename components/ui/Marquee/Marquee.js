"use client";

import {useEffect, useRef} from "react";
import styles from "./Marquee.module.scss";

const COPIES = 4;

export default function Marquee({ items, speed = 40, separator = "//", className = "" }) {
  const track = useRef(null);

  useEffect(() => {
    const element = track.current;
    const setDuration = () => {
      const distance = element.scrollWidth / COPIES;
      element.style.setProperty("--marquee-duration", `${distance / speed}s`);
    };

    setDuration();
    const size = new ResizeObserver(setDuration);
    size.observe(element);
    return () => size.disconnect();
  }, [speed]);

  return (
    <div className={`${styles.marquee} ${className}`}>
      <div ref={track} className={styles.track}>
        {Array.from({length: COPIES}, (_, copy) => (
          <ul key={copy} aria-hidden={copy > 0 ? "true" : undefined} className={styles.group}>
            {items.map((item) => (
              <li key={item} className={styles.item}>
                {item}
                <span aria-hidden="true" className={styles.separator}>{separator}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
