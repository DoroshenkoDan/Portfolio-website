"use client";

import {useEffect, useRef, useState} from "react";
import ScrollHint from "@/components/ui/ScrollHint";
import {getPageTransitioner} from "@/lib/pageTransition";
import styles from "./HomeScrollHint.module.scss";

export default function HomeScrollHint() {
  const top = useRef(null);
  const bottom = useRef(null);
  const [{edge, visible}, setHint] = useState({edge: "top", visible: false});

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for(const {target, isIntersecting} of entries) {
        const name = target.dataset.edge;
        setHint((current) => {
          if(isIntersecting) return {edge: name, visible: true};
          return current.edge === name ? {edge: name, visible: false} : current;
        });
      }
    });
    observer.observe(top.current);
    observer.observe(bottom.current);
    return () => observer.disconnect();
  }, []);

  const next = () => {
    if(edge === "bottom") getPageTransitioner()?.go(1);
    else window.scrollTo({top: window.innerHeight, behavior: "smooth"});
  };

  return (
    <>
      <span ref={top} data-edge="top" aria-hidden="true" className={styles.top} />
      <span ref={bottom} data-edge="bottom" aria-hidden="true" className={styles.bottom} />
      <ScrollHint visible={visible} onClick={next} className={`${styles.hint} ${edge === "top" ? styles.atTop : ""}`} />
    </>
  );
}
