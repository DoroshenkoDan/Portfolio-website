import styles from "./ProjectIndex.module.scss";

export default function ProjectIndex({ items, index, label, onSelect }) {
  return (
    <nav aria-label={label} className={styles.panel}>
      <p aria-hidden="true" className={styles.head}>$ cd ~/projects &amp;&amp; ls -1</p>
      <ol className={styles.list}>
        {items.map(({id, title}, position) => (
          <li key={id}>
            <button
              type="button"
              aria-label={title}
              aria-current={position === index ? "true" : undefined}
              onClick={() => onSelect(position)}
              className={styles.item}
            >
              <span aria-hidden="true" className={styles.pointer}>&gt;</span>
              <span aria-hidden="true" className={styles.name}>{id}.md</span>
              <span aria-hidden="true" className={styles.caret} />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
