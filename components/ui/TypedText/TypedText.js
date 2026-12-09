"use client";

import {useEffect, useState} from "react";
import styles from "./TypedText.module.scss";

const CHAR_DELAY = 18;

export default function TypedText({ text, delay = 0, className = "" }) {
  const [count, setCount] = useState(-1);
  const done = count >= text.length;

  useEffect(() => {
    if(done) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = reduced ? 0 : count < 0 ? delay : CHAR_DELAY;
    const timer = setTimeout(() => setCount(reduced ? text.length : count + 1), wait);
    return () => clearTimeout(timer);
  }, [count, done, delay, text]);

  const typed = Math.max(count, 0);

  return (
    <p className={className}>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden="true">
        {text.slice(0, typed)}
        {count >= 0 && <span className={styles.caret} />}
        <span className={styles.untyped}>{text.slice(typed)}</span>
      </span>
    </p>
  );
}
