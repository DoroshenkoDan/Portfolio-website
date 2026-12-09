import styles from "./CommandLinks.module.scss";

export default function CommandLinks({ links, active, onSelect, className = "" }) {
  return (
    <div className={`${styles.links} ${className}`}>
      {links.map(({href, label, flag}) => (
        <a
          key={flag}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          data-selected={active === flag ? "" : undefined}
          onPointerEnter={() => onSelect(flag)}
          onFocus={() => onSelect(flag)}
          className={styles.link}
        >
          <span aria-hidden="true" className={styles.command}>
            <span className={styles.prompt}>$</span> open {flag}
          </span>
        </a>
      ))}
    </div>
  );
}
