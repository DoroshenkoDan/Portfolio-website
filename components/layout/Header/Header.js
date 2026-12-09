import {lang} from "next/root-params";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import Logo from "@/components/ui/Logo";
import Marquee from "@/components/ui/Marquee";
import ScrollProgress from "@/components/ui/ScrollProgress";
import {positions} from "@/data/hud";
import {navigation} from "@/data/navigation";
import {localizePath} from "@/lib/i18n/config";
import {getDictionary} from "@/lib/i18n/getDictionary";
import HeaderDock from "./HeaderDock";
import HeaderNav from "./HeaderNav";
import styles from "./Header.module.scss";

export default async function Header() {
  const locale = await lang();
  const {nav, header} = await getDictionary();
  const items = navigation.map(({key, href}) => ({
    key,
    href: localizePath(locale, href),
    label: nav[key],
  }));

  return (
    <>
      <header className={styles.header}>
        <Logo href={localizePath(locale, "/")} label={nav.home} />
        <Marquee items={positions} className={styles.marquee} />
        <div className={styles.desktopNav}>
          <HeaderNav items={items} label={header.navLabel} />
        </div>
        <LanguageSwitcher locale={locale} label={header.languageLabel} />
      </header>
      <HeaderDock className={styles.dock}>
        <ScrollProgress className={styles.progress} />
        <HeaderNav items={items} label={header.navLabel} />
      </HeaderDock>
    </>
  );
}
