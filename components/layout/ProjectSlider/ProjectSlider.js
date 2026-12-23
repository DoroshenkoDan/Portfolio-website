"use client";

import {useCallback, useMemo, useRef, useState} from "react";
import ProjectIndex from "@/components/layout/ProjectIndex";
import ProjectTerminal from "@/components/layout/ProjectTerminal";
import ProjectTerminalMobile from "@/components/layout/ProjectTerminalMobile";
import SwipeProgress from "@/components/layout/SwipeProgress";
import ScrollHint from "@/components/ui/ScrollHint";
import usePageEdges from "@/hooks/usePageEdges";
import useStepNavigation from "@/hooks/useStepNavigation";
import {getPageTransitioner} from "@/lib/pageTransition";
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

  const edges = useMemo(() => {
    const last = items.length - 1;
    const still = () => performance.now() >= lockedUntil.current;
    return {
      atStart: () => index === 0 && still(),
      atEnd: () => index === last && still(),
      enter(side, source) {
        if(source === "menu") return;
        const next = side === "end" ? last : 0;
        setIndex(next);
        setOpen(false);
        setActiveProject(next);
      },
    };
  }, [index, items.length]);

  usePageEdges(edges);

  const shared = {project, links, active, onSelect: setSelected};

  return (
    <>
      <ProjectTerminal {...shared} />
      <ProjectIndex items={items} index={index} label={labels.label} onSelect={select} />
      <ProjectTerminalMobile {...shared} labels={labels} open={open} onToggle={() => setOpen((value) => !value)} />
      <SwipeProgress index={index} total={items.length} />
      <ScrollHint
        visible={index === 0 || index === items.length - 1}
        onClick={() => (index === items.length - 1 ? getPageTransitioner()?.go(1) : step(1))}
        className={styles.hint}
      />
    </>
  );
}
