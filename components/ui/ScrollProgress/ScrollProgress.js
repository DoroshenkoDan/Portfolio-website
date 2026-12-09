"use client";

import {useCallback, useRef} from "react";
import useScrollProgress from "@/hooks/useScrollProgress";
import styles from "./ScrollProgress.module.scss";

export default function ScrollProgress({ className = "" }) {
  const root = useRef(null);
  const counter = useRef(null);

  const render = useCallback((progress) => {
    root.current.style.setProperty("--progress", progress);
    counter.current.textContent = String(Math.round(progress * 100)).padStart(3, "0");
  }, []);

  useScrollProgress(render);

  return (
    <div ref={root} aria-hidden="true" className={`${styles.progress} ${className}`}>
      <span ref={counter} className={styles.value}>000</span>
      <span className={styles.bar}>
        <span className={styles.fill} />
      </span>
      <span className={styles.value}>100</span>
    </div>
  );
}
