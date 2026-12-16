import {Fragment} from "react";
import styles from "./ErrorScreen.module.scss";

export default function Tape({ items, separator, copies }) {
  return (
    <span aria-hidden="true" className={styles.track}>
      {Array.from({length: copies}, (_, copy) => (
        <Fragment key={copy}>
          {items.map((item) => (
            <span key={item} className={styles.item}>
              {item}
              <span className={styles.separator}>{separator}</span>
            </span>
          ))}
        </Fragment>
      ))}
    </span>
  );
}
