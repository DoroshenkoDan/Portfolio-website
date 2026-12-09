"use client";

import {useEffect, useRef, useState} from "react";
import {setIntroReveal} from "@/webgl/sceneStatus";
import {buildLogoGrid, CELL, DENSE, hash, LOGO_COLUMNS, LOGO_SEED, LOGO_SRC, MOBILE_QUERY, placeLogo} from "./introField";
import useIntroLoad from "./useIntroLoad";
import styles from "./Intro.module.scss";

const LOGO_HOLD = 700;
const SCATTER = 900;
const REVEAL_TOTAL = 900;
const REVEAL_AT = 0.4;

function Field({ onEnd, onReveal }) {
  const canvas = useRef(null);
  const {done} = useIntroLoad(true);
  const live = useRef({done: false});
  const finish = useRef(onEnd);
  const reveal = useRef(onReveal);
  const stage = useRef("load");
  const [phase, setPhase] = useState("load");

  useEffect(() => {
    finish.current = onEnd;
    reveal.current = onReveal;
  }, [onEnd, onReveal]);

  useEffect(() => {
    live.current = {done};
  }, [done]);


  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext("2d");
    const font = getComputedStyle(document.body).fontFamily;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    let cell = CELL.desktop;
    let grid = {columns: LOGO_COLUMNS, rows: 0, mask: new Float32Array(0)};
    let box = {x: 0, y: 0, cell: 0};
    let frame = 0;
    let doneAt = 0;
    let ended = false;
    let revealed = false;
    const logo = new Image();
    logo.src = LOGO_SRC;

    const place = () => {
      grid = buildLogoGrid(logo);
      box = placeLogo(grid);
    };

    const resize = () => {
      element.width = window.innerWidth * ratio;
      element.height = window.innerHeight * ratio;
      cell = window.matchMedia(MOBILE_QUERY).matches ? CELL.mobile : CELL.desktop;
      place();
    };

    const draw = (now) => {
      const {done: finished} = live.current;
      if(finished && !doneAt) {
        doneAt = now;
        stage.current = "logo";
        setPhase("logo");
      }
      const since = doneAt ? now - doneAt : 0;
      const scatter = doneAt ? Math.max(0, (since - LOGO_HOLD) / SCATTER) : 0;
      if(scatter > 0 && stage.current !== "out") {
        stage.current = "out";
        setPhase("out");
      }
      if(scatter >= REVEAL_AT && !revealed) {
        revealed = true;
        reveal.current();
      }
      if(scatter >= 1 && !ended) {
        ended = true;
        finish.current();
        return;
      }

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      context.textAlign = "center";
      context.textBaseline = "middle";
      const tick = Math.floor(now / 90);
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      context.font = `500 ${box.cell * 0.82}px ${font}`;
      for(let row = 0; row < grid.rows; row += 1) {
        for(let col = 0; col < grid.columns; col += 1) {
          const index = row * grid.columns + col;
          if(grid.mask[index] <= 0.5) continue;
          const key = index + LOGO_SEED;
          const seed = hash(key);
          let x = box.x + (col + 0.5) * box.cell;
          let y = box.y + (row + 0.5) * box.cell;
          let alpha = 1;
          if(scatter > 0) {
            const dx = x - cx + (seed - 0.5) * 6 * cell;
            const dy = y - cy + (hash(key + 9.1) - 0.5) * 6 * cell;
            const push = scatter * scatter * (18 + seed * 40) * cell;
            const length = Math.hypot(dx, dy) || 1;
            x += dx / length * push;
            y += dy / length * push;
            alpha = 1 - scatter;
          }
          if(alpha <= 0.01) continue;
          const glyph = DENSE[Math.floor(hash(key * 3.7 + tick) * DENSE.length)];
          context.fillStyle = `rgba(214, 214, 220, ${alpha})`;
          context.fillText(glyph, x, y);
        }
      }
      frame = requestAnimationFrame(draw);
    };

    logo.onload = place;
    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div data-phase={phase} className={styles.field}>
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
}

let played = false;

export default function Intro() {
  const [seen] = useState(() => played);
  const [ended, setEnded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const active = !seen && !ended;
  const hiding = active && !revealed;

  useEffect(() => {
    if(!hiding) return undefined;
    const root = document.documentElement;
    root.dataset.intro = "";
    return () => { delete root.dataset.intro; };
  }, [hiding]);

  const reveal = () => {
    const root = document.documentElement;
    root.dataset.reveal = "";
    setIntroReveal(performance.now());
    window.setTimeout(() => { delete root.dataset.reveal; }, REVEAL_TOTAL);
    setRevealed(true);
  };

  useEffect(() => {
    played = true;
  }, []);

  const end = () => setEnded(true);

  if(!active) return false;
  return <Field onEnd={end} onReveal={reveal} />;
}
