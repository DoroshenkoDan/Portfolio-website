"use client";

import {useEffect, useState} from "react";
import {getStoryProgress} from "@/webgl/sceneStatus";
import {stage} from "@/webgl/storyConfig";
import styles from "./HomeLog.module.scss";

const MOBILE_QUERY = "(max-width: 767.98px)";
const WRITE = [0.03, 0.55];
const VISIBLE = 6;
const HIDE_AFTER = 0.58;

export default function HomeLog({ story }) {
  const lines = [...story.left, ...story.right];
  const [count, setCount] = useState(0);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if(!query.matches) return;
      const progress = getStoryProgress();
      setCount(Math.round(stage(progress, WRITE) * lines.length));
      setHidden(progress <= WRITE[0] || progress >= HIDE_AFTER);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [lines.length]);

  const first = Math.max(0, count - VISIBLE);

  return (
    <section aria-label={story.label} data-hidden={hidden ? "" : undefined} className={styles.log}>
      <p aria-hidden="true" className={styles.head}>$ cat ~/whoami.log</p>
      <ol aria-hidden="true" className={styles.lines}>
        {lines.slice(first, count).map((line, index) => (
          <li key={first + index} data-age={count - first - index - 1} className={styles.line}>
            <span className={styles.mark}>&gt;</span>
            <span className={styles.text}>{line}</span>
          </li>
        ))}
      </ol>
      <div className={styles.srOnly}>
        {lines.map((line) => <p key={line}>{line}</p>)}
      </div>
    </section>
  );
}
