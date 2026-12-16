"use client";

import {useParams} from "next/navigation";
import ErrorScreen from "@/components/layout/ErrorScreen";
import {errorTexts} from "@/data/errors";
import {defaultLocale, hasLocale, localizePath} from "@/lib/i18n/config";

export default function ErrorPage({ retry }) {
  const {lang} = useParams();
  const locale = hasLocale(lang) ? lang : defaultLocale;

  return <ErrorScreen code="500" texts={errorTexts[locale]} homeHref={localizePath(locale, "/")} onRetry={() => retry()} />;
}
