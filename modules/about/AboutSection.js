import {lang} from "next/root-params";
import {person} from "@/data/person";
import {getDictionary} from "@/lib/i18n/getDictionary";
import AboutSlides from "./AboutSlides";
import styles from "./AboutSection.module.scss";

export default async function AboutSection() {
  const locale = await lang();
  const {nav, about} = await getDictionary();
  const [first, last] = person.name[locale].split(" ");

  const slides = [
    {
      id: "cover",
      title: person.name[locale],
      content: (
        <div className={styles.cover}>
          <p className={styles.mark}>{about.mark}</p>
          <h2 className={styles.name}>
            <span>{first}</span>{" "}
            <span className={styles.last}>{last}</span>
          </h2>
          <p className={styles.role}>{about.role}</p>
        </div>
      ),
    },
    {
      id: "statement",
      title: about.statement.join(" "),
      content: (
        <div className={styles.statement}>
          <h3 className={styles.big}>{about.statement.map((line) => <span key={line}>{line} </span>)}</h3>
          <dl className={styles.facts}>
            {about.facts.map(({name, text}) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      ),
    },
    {
      id: "work",
      title: about.work,
      content: (
        <div className={styles.work}>
          <h3 className={styles.workTitle}>{about.work}</h3>
          <ol className={styles.services}>
            {about.services.map(({name, text}, index) => (
              <li key={name} className={styles.service}>
                <span aria-hidden="true" className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                <h4 className={styles.serviceName}>{name}</h4>
                <p className={styles.detail}>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
  ];

  return (
    <section id="about" aria-label={nav.about} className={styles.section}>
      <AboutSlides slides={slides} label={nav.about} />
    </section>
  );
}
