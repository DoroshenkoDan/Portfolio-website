"use client";

import {useEffect, useRef, useState} from "react";
import ScrollHint from "@/components/ui/ScrollHint";
import {getHomeNavigator} from "@/lib/homeNavigator";
import styles from "./HomeScrollHint.module.scss";

export default function HomeScrollHint() {
  const top = useRef(null);
  const bottom = useRef(null);
  const [edge, setEdge] = useState(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for(const {target, isIntersecting} of entries) {
        const name = target.dataset.edge;
        setEdge((current) => {
          if(isIntersecting) return name;
          return current === name ? null : current;
        });
      }
    });
    observer.observe(top.current);
    observer.observe(bottom.current);
    return () => observer.disconnect();
  }, []);

  const next = () => {
    if(edge === "bottom") getHomeNavigator()?.("about");
    else window.scrollTo({top: window.innerHeight, behavior: "smooth"});
  };

  return (
    <>
      <span ref={top} data-edge="top" aria-hidden="true" className={styles.top} />
      <span ref={bottom} data-edge="bottom" aria-hidden="true" className={styles.bottom} />
      <ScrollHint visible={edge !== null} onClick={next} className={styles.hint} />
    </>
  );
}
