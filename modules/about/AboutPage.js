import {getDictionary} from "@/lib/i18n/getDictionary";
import {pageHeading} from "@/lib/pageMetadata";
import AboutSection from "./AboutSection";
import styles from "./AboutPage.module.scss";

export default async function AboutPage() {
  const {metadata} = await getDictionary();

  return (
    <main>
      <h1 className={styles.srOnly}>{pageHeading(metadata, "about")}</h1>
      <AboutSection />
    </main>
  );
}
