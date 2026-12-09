"use client";

import {Menu} from "@base-ui/react/menu";
import Link from "next/link";
import {usePathname} from "next/navigation";
import ScrollRail from "@/components/ui/ScrollRail";
import {uiScale} from "@/lib/uiScale";
import {LOCALE_COOKIE, localeNames, localizePath, locales, stripLocale} from "@/lib/i18n/config";
import styles from "./LanguageSwitcher.module.scss";

function rememberLocale(locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export default function LanguageSwitcher({ locale, label }) {
  const route = stripLocale(usePathname());
  const pad = (value) => String(value).padStart(2, "0");
  const counter = `${pad(locales.indexOf(locale) + 1)}/${pad(locales.length)}`;

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger openOnHover delay={60} closeDelay={150} aria-label={label} className={styles.trigger}>
        {locale}
        <span aria-hidden="true" className={styles.caret} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={() => 26 * uiScale()} alignOffset={() => -20 * uiScale()} className={styles.positioner}>
          <Menu.Popup className={styles.popup}>
            <ScrollRail label={counter} className={styles.list}>
              {locales.map((item) => (
                <Menu.LinkItem
                  key={item}
                  closeOnClick
                  render={<Link href={localizePath(item, route)} />}
                  aria-current={item === locale ? "true" : undefined}
                  onClick={() => rememberLocale(item)}
                  className={styles.item}
                >
                  <span data-text={localeNames[item]} className={styles.label}>{localeNames[item]}</span>
                  <span aria-hidden="true" className={styles.code}>{item}</span>
                </Menu.LinkItem>
              ))}
            </ScrollRail>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
