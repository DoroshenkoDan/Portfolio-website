import localFont from "next/font/local";
import {lang} from "next/root-params";
import Header from "@/components/layout/Header";
import Intro from "@/components/layout/Intro";
import PageTransition from "@/components/layout/PageTransition";
import InlineScript from "@/components/ui/InlineScript";
import {locales} from "@/lib/i18n/config";
import {getDictionary} from "@/lib/i18n/getDictionary";
import {SITE_URL} from "@/lib/site";
import Stage from "@/webgl/Stage";
import "../globals.scss";

const firaCode = localFont({
  src: "../../fonts/FiraCode-VariableFont_wght.ttf",
  weight: "300 700",
  style: "normal",
  variable: "--font-fira-code",
  display: "swap",
});

const INTRO_START = "(function(){try{history.scrollRestoration='manual';scrollTo(0,0)}catch(e){}document.documentElement.dataset.intro=''})()";

export const viewport = {
  viewportFit: "cover",
  themeColor: "#08080b",
};

export function generateStaticParams() {
  return locales.map((locale) => ({lang: locale}));
}

export async function generateMetadata() {
  const {metadata} = await getDictionary();
  return {
    metadataBase: new URL(SITE_URL),
    title: {default: metadata.home.title, template: metadata.titleTemplate},
    description: metadata.home.description,
  };
}

export default async function RootLayout({ children }) {
  return (
    <html lang={await lang()} className={firaCode.variable} suppressHydrationWarning>
      <head>
        <InlineScript html={INTRO_START} />
      </head>
      <body>
        <Stage />
        <Header />
        <PageTransition />
        <Intro />
        {children}
      </body>
    </html>
  );
}
