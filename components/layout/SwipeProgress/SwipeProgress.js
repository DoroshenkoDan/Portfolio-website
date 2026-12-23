import styles from "./SwipeProgress.module.scss";

const pad = (value) => String(value).padStart(2, "0");

function cellState(position, index) {
  if(position < index) return "past";
  return position === index ? "now" : "next";
}

export default function SwipeProgress({ index, total }) {
  return (
    <div className={styles.progress}>
      <span aria-hidden="true" className={styles.hint}>
        <span className={styles.word}>Scroll</span>
        <span className={styles.arrow}>&gt;</span>
      </span>
      <span aria-hidden="true" className={styles.cells}>
        {Array.from({length: total}, (_, position) => (
          <span key={position} data-state={cellState(position, index)} className={styles.cell} />
        ))}
      </span>
      <span className={styles.counter}>{pad(index + 1)}/{pad(total)}</span>
    </div>
  );
}
