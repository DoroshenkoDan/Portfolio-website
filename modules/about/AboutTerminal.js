import Link from "next/link";
import styles from "./AboutTerminal.module.scss";

export default function AboutTerminal({ blocks, title }) {
  const steps = blocks.flatMap((block) => [
    {kind: "command", text: block.command},
    ...(block.lines ?? []).map((line) => ({kind: "line", ...line})),
    ...(block.link ? [{kind: "link", ...block.link}] : []),
  ]);
  const shown = steps.length;

  return (
    <div className={styles.window}>
      <p aria-hidden="true" className={styles.title}>{title}</p>
      <div aria-hidden="true" data-own-scroll="" className={styles.output}>
        {steps.slice(0, shown).map((step, index) => (
          <p
            key={index}
            data-kind={step.kind}
            data-current={index === shown - 1 ? "" : undefined}
            className={styles.step}
          >
            <span className={styles.content}>
              {step.kind === "command" && <><span className={styles.prompt}>$</span> {step.text}</>}
              {step.kind === "line" && (
                <>
                  {step.name && <span className={styles.name}>{step.name}</span>}
                  <span className={styles.text}>{step.text}</span>
                </>
              )}
              {step.kind === "link" && <Link href={step.href} tabIndex={-1} className={styles.link}>&gt; {step.label}</Link>}
            </span>
          </p>
        ))}
      </div>
      <div className={styles.srOnly}>
        {steps.map((step, index) => (
          <p key={index}>
            {step.kind === "link" ? <Link href={step.href}>{step.label}</Link> : [step.name, step.text].filter(Boolean).join(" ")}
          </p>
        ))}
      </div>
    </div>
  );
}
