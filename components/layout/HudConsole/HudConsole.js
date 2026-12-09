import Marquee from "@/components/ui/Marquee";
import ScrollProgress from "@/components/ui/ScrollProgress";
import {positions} from "@/data/hud";
import {getDictionary} from "@/lib/i18n/getDictionary";
import HudStatus from "./HudStatus";
import styles from "./HudConsole.module.scss";

export default async function HudConsole() {
  const {hud} = await getDictionary();

  return (
    <aside aria-label={hud.label} className={styles.console}>
      <Marquee items={positions} />
      <HudStatus labels={hud} />
      <ScrollProgress />
    </aside>
  );
}
