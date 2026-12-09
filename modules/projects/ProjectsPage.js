import ProjectSlider from "@/components/layout/ProjectSlider";
import {projects} from "@/data/projects";
import {getDictionary} from "@/lib/i18n/getDictionary";
import {pageHeading} from "@/lib/pageMetadata";
import ProjectsList from "./ProjectsList";
import styles from "./ProjectsPage.module.scss";

export default async function ProjectsPage() {
  const {projects: texts, metadata} = await getDictionary();
  const items = projects.map(({id, title, site, github}) => ({id, title, site, github, description: texts.items[id]}));

  return (
    <main className={styles.page}>
      <h1 className={styles.srOnly}>{pageHeading(metadata, "projects")}</h1>
      <ProjectSlider labels={texts} items={items} />
      <ProjectsList items={items} labels={texts} />
    </main>
  );
}
