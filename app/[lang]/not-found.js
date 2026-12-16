import {lang} from "next/root-params";
import ErrorScreen from "@/components/layout/ErrorScreen";
import {errorTexts} from "@/data/errors";
import {defaultLocale, hasLocale, localizePath} from "@/lib/i18n/config";

export default async function NotFound() {
  const requested = await lang();
  const locale = hasLocale(requested) ? requested : defaultLocale;
  return <ErrorScreen code="404" texts={errorTexts[locale]} homeHref={localizePath(locale, "/")} />;
}
