import CommandLinks from "@/components/ui/CommandLinks";
import TypedText from "@/components/ui/TypedText";
import styles from "./ProjectTerminal.module.scss";

const START_DELAY = 250;

export default function ProjectTerminal({ project, links, active, onSelect }) {
  return (
    <aside className={styles.terminal}>
      <p className={styles.head}>$ cat {project.id}.md</p>
      <div key={project.id} aria-live="polite" className={styles.body}>
        <p className={styles.line}>
          <span aria-hidden="true" className={styles.mark}>&gt;</span>
          <span className={styles.name}>{project.title}</span>
        </p>
        <TypedText text={project.description} delay={START_DELAY} className={styles.description} />
        <CommandLinks links={links} active={active} onSelect={onSelect} className={styles.links} />
      </div>
    </aside>
  );
}
