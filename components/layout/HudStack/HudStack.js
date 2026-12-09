import ScrollFollow from "@/components/ui/ScrollFollow";
import {stack} from "@/data/stack";
import {getDictionary} from "@/lib/i18n/getDictionary";
import styles from "./HudStack.module.scss";

export default async function HudStack() {
  const {hud} = await getDictionary();
  const total = stack.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <aside aria-label={hud.stack.title} className={styles.panel}>
      <p className={styles.head}>
        <span>{hud.stack.title}</span>
        <span className={styles.total}>[{total}]</span>
      </p>
      <ScrollFollow className={styles.list}>
        <dl className={styles.groups}>
          {stack.map(({key, items}) => (
            <div key={key} className={styles.group}>
              <dt className={styles.name}>{hud.stack.groups[key]}</dt>
              <dd className={styles.items}>
                <ul>
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </ScrollFollow>
    </aside>
  );
}
