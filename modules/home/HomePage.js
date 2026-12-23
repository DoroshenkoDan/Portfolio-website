import {lang} from "next/root-params";
import HudConsole from "@/components/layout/HudConsole";
import HudStack from "@/components/layout/HudStack";
import HudTerminal from "@/components/layout/HudTerminal";
import DesktopOnly from "@/components/ui/DesktopOnly";
import {getDictionary} from "@/lib/i18n/getDictionary";
import {homeJsonLd, serializeJsonLd} from "@/lib/jsonLd";
import {pageHeading} from "@/lib/pageMetadata";
import HomeColumns from "./HomeColumns";
import HomeScrollHint from "./HomeScrollHint";
import HomeTrack from "./HomeTrack";
import styles from "./HomePage.module.scss";

export default async function HomePage() {
  const locale = await lang();
  const {story, metadata} = await getDictionary();

  return (
    <main className={styles.page}>
     <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(homeJsonLd(locale))}} />
     <h1 className={styles.srOnly}>{pageHeading(metadata, "home")}</h1>
     <DesktopOnly>
       <HudTerminal />
       <HudConsole />
       <HudStack />
     </DesktopOnly>
     <HomeTrack>
       <HomeColumns story={story} />
     </HomeTrack>
     <HomeScrollHint />
    </main>
  );
}
