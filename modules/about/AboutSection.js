import {lang} from "next/root-params";
import {localizePath} from "@/lib/i18n/config";
import {getDictionary} from "@/lib/i18n/getDictionary";
import AboutTerminal from "./AboutTerminal";
import styles from "./AboutSection.module.scss";

export default async function AboutSection() {
  const locale = await lang();
  const {nav, about} = await getDictionary();

  const blocks = [
    {command: "whoami", lines: about.whoami},
    {command: "services", lines: about.services},
    {command: "./contact", link: {href: localizePath(locale, "/contacts"), label: about.contact}},
  ];

  return (
    <section id="about" className={styles.section}>
      <h2 className={styles.srOnly}>{nav.about}</h2>
      <AboutTerminal blocks={blocks} title="dor-dan@portfolio: ~/about" />
    </section>
  );
}
