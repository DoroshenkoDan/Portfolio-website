"use client";

import {useCallback, useLayoutEffect, useRef} from "react";
import useScrollProgress from "@/hooks/useScrollProgress";
import styles from "./ScrollFollow.module.scss";

export default function ScrollFollow({ children, className = "" }) {
  const viewport = useRef(null);
  const content = useRef(null);
  const progress = useRef(0);
  const overflow = useRef(0);

  const apply = useCallback(() => {
    content.current.style.transform = `translate3d(0, ${-progress.current * overflow.current}px, 0)`;
  }, []);

  const follow = useCallback((value) => {
    progress.current = value;
    apply();
  }, [apply]);

  useScrollProgress(follow);

  useLayoutEffect(() => {
    const measure = () => {
      overflow.current = Math.max(content.current.scrollHeight - viewport.current.clientHeight, 0);
      apply();
    };

    measure();
    const size = new ResizeObserver(measure);
    size.observe(viewport.current);
    size.observe(content.current);
    return () => size.disconnect();
  }, [apply]);

  return (
    <div ref={viewport} className={`${styles.viewport} ${className}`}>
      <div ref={content} className={styles.content}>
        {children}
      </div>
    </div>
  );
}
