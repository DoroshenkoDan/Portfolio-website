"use client";

import {useCallback, useRef, useState} from "react";
import ProjectIndex from "@/components/layout/ProjectIndex";
import ProjectTerminal from "@/components/layout/ProjectTerminal";
import ProjectTerminalMobile from "@/components/layout/ProjectTerminalMobile";
import SwipeProgress from "@/components/layout/SwipeProgress";
import ScrollHint from "@/components/ui/ScrollHint";
import useStepNavigation from "@/hooks/useStepNavigation";
import {turnDuration} from "@/webgl/Device/deviceConfig";
import {getActiveProject, setActiveProject} from "@/webgl/sceneStatus";
import styles from "./ProjectSlider.module.scss";

export default function ProjectSlider({ labels, items }) {
  const [index, setIndex] = useState(getActiveProject);
  const [selected, setSelected] = useState("--site");
  const [open, setOpen] = useState(false);
  const lockedUntil = useRef(0);
  const project = items[index];

  const links = [
    {href: project.site, label: labels.site, flag: "--site"},
    {href: project.github, label: labels.github, flag: "--repo"},
  ].filter(({href}) => href);
  const active = links.some(({flag}) => flag === selected) ? selected : links[0]?.flag;

  const select = useCallback((next) => {
    const now = performance.now();
    if(next === index || next < 0 || next >= items.length || now < lockedUntil.current) return false;
    lockedUntil.current = now + turnDuration * 1000;
    setIndex(next);
    setOpen(false);
    setActiveProject(next);
    return true;
  }, [index, items.length]);

  const step = useCallback((direction) => select(index + direction), [index, select]);

  useStepNavigation(step, turnDuration * 1000);

  const shared = {project, links, active, onSelect: setSelected};

  return (
    <>
      <ProjectTerminal {...shared} />
      <ProjectIndex items={items} index={index} label={labels.label} onSelect={select} />
      <ProjectTerminalMobile {...shared} labels={labels} open={open} onToggle={() => setOpen((value) => !value)} />
      <SwipeProgress index={index} total={items.length} />
      <ScrollHint visible={index === 0} onClick={() => step(1)} className={styles.hint} />
    </>
  );
}
