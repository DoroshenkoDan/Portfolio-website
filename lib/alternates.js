import {navigation} from "@/data/navigation";
import {defaultLocale, locales, localizePath} from "@/lib/i18n/config";

const CANONICAL_PAGE = {about: "home"};

export const indexedPages = navigation.filter(({key}) => !CANONICAL_PAGE[key]);

export function canonicalHref(page) {
  return navigation.find(({key}) => key === (CANONICAL_PAGE[page] ?? page)).href;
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
