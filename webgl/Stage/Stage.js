"use client";

import {useEffect, useRef} from "react";
import dynamic from "next/dynamic";
import {stripLocale} from "@/lib/i18n/config";
import {holdIntro} from "@/webgl/sceneStatus";
import {AVATAR_ROUTES} from "./routes";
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

  // On the figure's routes the first-visit intro waits until the figure can appear without a stall: its shaders
  // are compiled under the intro, and the figure releases the hold once they are (see AvatarModel). It is held here,
  // as the page starts, because the scene itself loads later and the intro could be done waiting before it exists
  useEffect(() => {
    if('intro' in document.documentElement.dataset && AVATAR_ROUTES.includes(stripLocale(window.location.pathname))) holdIntro("avatar");
  }, []);
  return (
    <div ref={ref} className={styles.stage}>
      <StageScene />
    </div>
  );
}
