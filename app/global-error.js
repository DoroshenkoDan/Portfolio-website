"use client";

import ErrorScreen from "@/components/layout/ErrorScreen";
import {errorTexts} from "@/data/errors";
import {firaCode} from "@/fonts/firaCode";
import "./globals.scss";

export default function GlobalError({ retry }) {
  return (
    <html lang="en" className={firaCode.variable}>
      <body>
        <title>{errorTexts.en.title}</title>
        <ErrorScreen backdrop code="500" texts={errorTexts.en} homeHref="/" onRetry={() => retry()} />
      </body>
    </html>
  );
}
