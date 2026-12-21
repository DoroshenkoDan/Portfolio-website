import Image from "next/image";
import styles from "./ErrorScreen.module.scss";

const DIGITS_WIDTH = {404: 1007, 500: 965};

export default function ErrorScreen({ code, texts, homeHref, onRetry, backdrop = false }) {
  return (
    <main data-dim={code === "500" && !backdrop ? "" : undefined} data-backdrop={backdrop ? "" : undefined} className={styles.page}>
      <div className={styles.spread}>
        <h1 className={styles.title}>{texts.title}</h1>
        <Image src={`/textures/errors/${code}.svg`} alt={`${texts.error} ${code}`} width={DIGITS_WIDTH[code]} height={454} preload draggable={false} className={styles.digits} />
        <div className={styles.exit}>
          <h2 className={styles.signal}>{texts.signal}</h2>
          <p className={styles.text}>{onRetry ? texts.retryText : texts.text}</p>
          <div className={styles.actions}>
            {onRetry
              ? <button type="button" onClick={onRetry} className={styles.action}>{texts.retry}</button>
              : <a href={homeHref} className={styles.action}>{texts.home}</a>}
          </div>
        </div>
      </div>
    </main>
  );
}
