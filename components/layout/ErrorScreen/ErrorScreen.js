import Tape from "./Tape";
import styles from "./ErrorScreen.module.scss";

export default function ErrorScreen({ code, texts, homeHref, onRetry, backdrop = false }) {
  return (
    <main data-dim={code === "500" && !backdrop ? "" : undefined} data-backdrop={backdrop ? "" : undefined} className={styles.page}>
      <div className={styles.srOnly}>
        <h1>{texts.title}</h1>
        <p>{texts.error} {code}. {texts.text}</p>
      </div>
      <div className={styles.figure} style={{"--code-image": `url("/textures/errors/${code}.svg")`}}>
        <div className={styles.back}>
          <Tape items={[texts.title, `${texts.error} ${code}`, texts.signal]} separator="//" copies={16} />
        </div>
        <span aria-hidden="true" className={styles.digits} />
        <div className={styles.actions}>
          {onRetry && <button type="button" onClick={onRetry} className={styles.action}>{texts.retry}</button>}
          <a href={homeHref} className={styles.action}>{texts.home}</a>
        </div>
      </div>
    </main>
  );
}
