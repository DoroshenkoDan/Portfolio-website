import {getLanguages, indexedPages} from "@/lib/alternates";
import {locales, localizePath} from "@/lib/i18n/config";
import {SITE_URL} from "@/lib/site";

export default function sitemap() {
  return indexedPages.flatMap(({href}) => locales.map((locale) => ({
    url: SITE_URL + localizePath(locale, href),
    alternates: {languages: getLanguages(href, SITE_URL)},
  })));
}
