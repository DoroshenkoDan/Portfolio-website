"use client";

import {useEffect} from "react";
import usePageEdges from "@/hooks/usePageEdges";
import {windowEdges} from "@/lib/windowEdges";
import {setStoryProgress} from "@/webgl/sceneStatus";
import styles from "./HomePage.module.scss";

export default function HomeTrack({ children }) {
  usePageEdges(windowEdges);

  useEffect(() => {
    const progress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setStoryProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };

    progress();
    window.addEventListener("scroll", progress, {passive: true});
    window.addEventListener("resize", progress);
    return () => {
      window.removeEventListener("scroll", progress);
      window.removeEventListener("resize", progress);
      setStoryProgress(0);
    };
  }, []);

  return <div className={styles.track}>{children}</div>;
}
