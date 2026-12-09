"use client";

import {useEffect, useRef} from "react";
import dynamic from "next/dynamic";
import styles from "./Stage.module.scss";

const StageScene = dynamic(() => import("./StageScene"), { ssr: false });

// the same width where the page styles switch to their phone layout (app/styles/_breakpoints.scss)
const MOBILE_QUERY = "(max-width: 767.98px)";

// Chrome on iOS resizes the whole page while its bars slide, so every CSS height follows them and the
// canvas would rebuild its effect buffers each time. On phones the stage takes a pixel height that only
// grows: the canvas settles at the tallest the screen has been and stays there; a new width (turning
// the phone) starts over.
function useSteadyHeight(ref) {
  useEffect(() => {
    const stage = ref.current;
    const query = window.matchMedia(MOBILE_QUERY);
    let width = 0;
    let height = 0;
    const update = () => {
      if(!query.matches) {
        stage.style.height = "";
        width = 0;
        return;
      }
      if(window.innerWidth !== width) {
        width = window.innerWidth;
        stage.style.height = "";
        height = 0;
      }
      const next = Math.max(height, Math.ceil(stage.getBoundingClientRect().height), window.innerHeight);
      if(next === height) return;
      height = next;
      stage.style.height = `${height}px`;
    };
    update();
    window.addEventListener("resize", update);
    query.addEventListener("change", update);
    return () => {
      window.removeEventListener("resize", update);
      query.removeEventListener("change", update);
    };
  }, [ref]);
}

export default function Stage() {
  const ref = useRef(null);
  useSteadyHeight(ref);
  return (
    <div ref={ref} className={styles.stage}>
      <StageScene />
    </div>
  );
}
