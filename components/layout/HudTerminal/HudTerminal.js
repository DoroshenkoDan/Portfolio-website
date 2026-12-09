"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import useScrollProgress from "@/hooks/useScrollProgress";
import {printLabels} from "@/webgl/Avatar/prints";
import {getStatus, subscribeAngle, subscribePrintFound, subscribeStatus} from "@/webgl/sceneStatus";
import styles from "./HudTerminal.module.scss";

const VISIBLE_LINES = 6;
const IDLE_AFTER = 20_000;
const DEDICATED_AFTER = 120_000;
const SPEEDRUN_UNDER = 60_000;
const SCROLL_MARKS = [0.25, 0.5, 0.75];

const clock = (ms) => {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

export default function HudTerminal() {
  const startedAt = useRef(null);
  const nextId = useRef(1);
  const done = useRef(new Set());
  const [lines, setLines] = useState([{id: 0, text: "SESSION STARTED", time: "00:00", achievement: false}]);

  const push = useCallback((text, achievement = false) => {
    startedAt.current ??= performance.now();
    const time = clock(performance.now() - startedAt.current);
    const id = nextId.current++;
    setLines((current) => [...current, {id, text, time, achievement}].slice(-VISIBLE_LINES));
  }, []);

  const once = useCallback((key, text, achievement) => {
    if(done.current.has(key)) return;
    done.current.add(key);
    push(text, achievement);
  }, [push]);

  const onScroll = useCallback((progress) => {
    SCROLL_MARKS.forEach((mark) => {
      if(progress >= mark) once(`scroll-${mark}`, `SCROLL ${mark * 100}%`);
    });
    if(progress >= 0.99) once("end", "END OF THE LINE", true);
  }, [once]);

  useScrollProgress(onScroll);

  useEffect(() => {
    startedAt.current ??= performance.now();
    const timers = [];
    let idleTimer;

    const restartIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => push("STILL HERE?"), IDLE_AFTER);
    };
    const onPointer = () => {
      once("cursor", "SUBJECT DETECTED");
      restartIdle();
    };

    const dedicated = DEDICATED_AFTER - (performance.now() - startedAt.current);
    timers.push(setTimeout(() => once("dedicated", "DEDICATED VIEWER", true), Math.max(dedicated, 0)));
    restartIdle();

    const activity = ["wheel", "keydown", "touchstart", "scroll"];
    window.addEventListener("pointermove", onPointer, {passive: true});
    activity.forEach((type) => window.addEventListener(type, restartIdle, {passive: true}));

    const stopStatus = subscribeStatus(() => {
      if(getStatus().lampOn) once("lamp", "UV LAMP ONLINE");
    });

    const stopPrints = subscribePrintFound((id, found, total) => {
      push(`PRINT FOUND: ${printLabels[id]} // ${found}/${total}`);
      if(found < total) return;
      once("forensics", "FORENSICS EXPERT", true);
      if(performance.now() - startedAt.current < SPEEDRUN_UNDER) once("speedrun", "SPEEDRUN", true);
    });

    let previous = null;
    let turned = 0;
    const stopAngle = subscribeAngle((degrees) => {
      if(previous !== null) turned += Math.abs(((degrees - previous + 540) % 360) - 180);
      previous = degrees;
      if(turned >= 360) once("rotation", "FULL ROTATION");
    });

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(idleTimer);
      window.removeEventListener("pointermove", onPointer);
      activity.forEach((type) => window.removeEventListener(type, restartIdle));
      stopStatus();
      stopPrints();
      stopAngle();
    };
  }, [once, push]);

  return (
    <aside aria-label="Event log" className={styles.terminal}>
      <ol role="log" className={styles.lines}>
        {lines.map(({id, text, time, achievement}) => (
          <li key={id} data-achievement={achievement ? "" : undefined} className={styles.line}>
            <span aria-hidden="true" className={styles.mark}>{achievement ? "★" : ">"}</span>
            <span data-text={text} className={styles.label}>{text}</span>
            <span className={styles.time}>{time}</span>
          </li>
        ))}
      </ol>
      <span aria-hidden="true" className={styles.caret} />
    </aside>
  );
}
