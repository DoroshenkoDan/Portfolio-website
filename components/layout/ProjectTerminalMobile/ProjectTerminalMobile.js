"use client";

import {useId} from "react";
import CommandLinks from "@/components/ui/CommandLinks";
import TypedText from "@/components/ui/TypedText";
import styles from "./ProjectTerminalMobile.module.scss";

const START_DELAY = 200;

export default function ProjectTerminalMobile({ project, links, active, onSelect, labels, open, onToggle }) {
  const detailsId = useId();

  return (
    <aside className={styles.terminal} data-open={open ? "" : undefined}>
      <div className={styles.head}>
        <p className={styles.command}>$ cat {project.id}.md</p>
        <div className={styles.row}>
          <p key={project.id} aria-live="polite" className={styles.title}>
            <span aria-hidden="true" className={styles.mark}>&gt;</span>
            {project.title}
          </p>
          <button type="button" aria-expanded={open} aria-controls={detailsId} onClick={onToggle} className={styles.toggle}>
            <span aria-hidden="true">[{open ? "−" : "+"}]</span> {open ? labels.less : labels.more}
          </button>
        </div>
      </div>
      <div id={detailsId} inert={!open} className={styles.drawer}>
        <div className={styles.drawerInner}>
          <div className={styles.details}>
            {open
              ? <TypedText key={project.id} text={project.description} delay={START_DELAY} className={styles.description} />
              : <p className={styles.description}>{project.description}</p>}
            <CommandLinks links={links} active={active} onSelect={onSelect} />
          </div>
        </div>
      </div>
    </aside>
  );
}
