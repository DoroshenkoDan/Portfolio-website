import styles from "./ProjectsPage.module.scss";

export default function ProjectsList({ items, labels }) {
  return (
    <ul className={styles.srOnly}>
      {items.map(({id, title, description, site, github}) => (
        <li key={id}>
          <article>
            <h2>{title}</h2>
            <p>{description}</p>
            <a href={site} tabIndex={-1}>{labels.site}: {title}</a>
            {github && <a href={github} tabIndex={-1}>{labels.github}: {title}</a>}
          </article>
        </li>
      ))}
    </ul>
  );
}
