import styles from "./ScrollHint.module.scss";

export default function ScrollHint({ visible, onClick, className = "" }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      data-on={visible ? "" : undefined}
      onClick={onClick}
      className={`${styles.hint} ${className}`}
    >
      <svg viewBox="0 0 44 66" className={styles.icon}>
        <path d="M2 2l20 16 20-16" />
        <path d="M2 24l20 16 20-16" />
        <path d="M2 46l20 16 20-16" />
      </svg>
    </button>
  );
}
