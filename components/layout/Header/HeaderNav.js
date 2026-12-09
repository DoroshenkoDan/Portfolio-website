"use client";

import {useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {getHomeNavigator} from "@/lib/homeNavigator";
import {stripLocale} from "@/lib/i18n/config";
import styles from "./Header.module.scss";

const SECTIONS = {home: null, about: "about"};
const ONE_PAGE = ["/", "/about"];

function scrollToSection(event, key, pathname) {
  if(!(key in SECTIONS) || !ONE_PAGE.includes(stripLocale(pathname))) return;
  const navigate = getHomeNavigator();
  if(!navigate) return;
  event.preventDefault();
  navigate(key);
}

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
          onClick={(event) => {
            setGlitching(key);
            scrollToSection(event, key, pathname);
          }}
          onAnimationEnd={() => setGlitching(null)}
          className={styles.link}
        >
          <span data-text={itemLabel} className={styles.label}>{itemLabel}</span>
        </Link>
      ))}
    </nav>
  );
}
