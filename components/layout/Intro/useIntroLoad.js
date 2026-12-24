"use client";

import {useEffect, useState} from "react";
import {introHeld} from "@/webgl/sceneStatus";

const MIN_DURATION = 1500;
const HOLD_LIMIT = 4000;

const FILES = [
  "/models/Colored.glb",
  "/textures/dd-logo.png",
  "/textures/prints/hand.png",
  "/textures/prints/alien.png",
  "/textures/prints/react.svg",
];

async function download(url, onBytes) {
  const response = await fetch(url);
  const total = Number(response.headers.get("content-length")) || 0;
  if(!response.body) {
    const size = (await response.arrayBuffer()).byteLength;
    onBytes(size, size);
    return;
  }
  const reader = response.body.getReader();
  let loaded = 0;
  for(;;) {
    const {done, value} = await reader.read();
    if(done) break;
    loaded += value.length;
    onBytes(loaded, Math.max(total, loaded));
  }
  onBytes(loaded, loaded);
}

export default function useIntroLoad(active) {
  const [state, setState] = useState({progress: 0, done: false});

  useEffect(() => {
    if(!active) return undefined;
    let alive = true;
    let frame = 0;
    const start = performance.now();
    const bytes = new Map();
    let fonts = false;
    let loaded = false;
    let readyAt = 0;

    const tick = () => {
      if(!alive) return;
      let loadedBytes = 0;
      let totalBytes = 0;
      bytes.forEach(([done, total]) => {
        loadedBytes += done;
        totalBytes += total;
      });
      const real = totalBytes ? loadedBytes / totalBytes : 0;
      const time = Math.min(1, (performance.now() - start) / MIN_DURATION);
      const ready = loaded && fonts && time >= 1;
      if(ready && !readyAt) readyAt = performance.now();
      const finished = ready && (!introHeld() || performance.now() - readyAt > HOLD_LIMIT);
      setState({progress: Math.min(loaded ? 1 : real * 0.98, time), done: finished});
      if(!finished) frame = requestAnimationFrame(tick);
    };

    document.fonts?.ready.then(() => { fonts = true; });
    Promise.allSettled(FILES.map((file) => download(file, (done, total) => bytes.set(file, [done, total]))))
      .then(() => { loaded = true; });
    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [active]);

  return state;
}
