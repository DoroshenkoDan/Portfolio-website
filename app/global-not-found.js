import ErrorScreen from "@/components/layout/ErrorScreen";
import {errorTexts} from "@/data/errors";
import {firaCode} from "@/fonts/firaCode";
import "./globals.scss";

export const metadata = {title: errorTexts.en.title};

export const viewport = {
  viewportFit: "cover",
  themeColor: "#08080b",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={firaCode.variable}>
      <body>
        <ErrorScreen backdrop code="404" texts={errorTexts.en} homeHref="/" />
      </body>
    </html>
  );
}
