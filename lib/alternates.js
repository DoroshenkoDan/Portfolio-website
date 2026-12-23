import {navigation} from "@/data/navigation";
import {defaultLocale, locales, localizePath} from "@/lib/i18n/config";

export function canonicalHref(page) {
  return navigation.find(({key}) => key === page).href;
}

export function getLanguages(href, base = "") {
  const languages = Object.fromEntries(locales.map((code) => [code, base + localizePath(code, href)]));
  return {...languages, "x-default": base + localizePath(defaultLocale, href)};
}

export function getAlternates(locale, href) {
  return {
    canonical: localizePath(locale, href),
    languages: getLanguages(href),
  };
}
