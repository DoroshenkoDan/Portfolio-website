"use client";

import {useLayoutEffect, useRef} from "react";
import useSceneStatus from "@/hooks/useSceneStatus";
import {subscribeAngle} from "@/webgl/sceneStatus";
import styles from "./HudConsole.module.scss";

export default function HudStatus({ labels }) {
  const {hasFigure, lampOn, printsFound, printsTotal} = useSceneStatus();
  const angle = useRef(null);

  useLayoutEffect(() => {
    if(!hasFigure) return;
    return subscribeAngle((degrees) => {
      angle.current.textContent = `${String(degrees).padStart(3, "0")}°`;
    });
  }, [hasFigure]);

  if(!hasFigure) return null;

  return (
    <dl className={styles.status}>
      <div className={styles.row}>
        <dt>{labels.lamp}</dt>
        <dd data-on={lampOn ? "" : undefined} className={styles.value}>{lampOn ? labels.on : labels.off}</dd>
      </div>
      <div className={styles.row}>
        <dt>{labels.print}</dt>
        <dd data-on={printsFound ? "" : undefined} className={styles.value}>{printsFound}/{printsTotal}</dd>
      </div>
      <div className={styles.row}>
        <dt>{labels.angle}</dt>
        <dd ref={angle} className={styles.value}>000°</dd>
      </div>
    </dl>
  );
}
