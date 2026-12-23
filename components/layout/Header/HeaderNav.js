"use client";

import {useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import styles from "./Header.module.scss";

export default function HeaderNav({ items, label }) {
  const pathname = usePathname();
  const [glitching, setGlitching] = useState(null);

  return (
    <nav aria-label={label} className={styles.nav}>
      {items.map(({key, href, label: itemLabel}) => (
        <Link
          key={key}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          data-glitch={glitching === key ? "" : undefined}
          onClick={() => setGlitching(key)}
          onAnimationEnd={() => setGlitching(null)}
          className={styles.link}
        >
          <span data-text={itemLabel} className={styles.label}>{itemLabel}</span>
        </Link>
      ))}
    </nav>
  );
}
