import {lang} from "next/root-params";
import {canonicalHref, getAlternates} from "@/lib/alternates";
import {locales} from "@/lib/i18n/config";
import {getDictionary} from "@/lib/i18n/getDictionary";
import {OG_IMAGE, SITE_NAME} from "@/lib/site";

const OG_LOCALES = {uk: "uk_UA", en: "en_US"};

export function pageMetadata(page) {
  const href = canonicalHref(page);

  return async function generateMetadata() {
    const locale = await lang();
    const {metadata} = await getDictionary();
    const {title, description} = metadata[page];
    const alternates = getAlternates(locale, href);

    return {
      title,
      description,
      alternates,
      openGraph: {
        type: "website",
        siteName: SITE_NAME,
        title: pageHeading(metadata, page),
        description,
        url: alternates.canonical,
        locale: OG_LOCALES[locale],
        images: [OG_IMAGE],
        alternateLocale: locales.filter((code) => code !== locale).map((code) => OG_LOCALES[code]),
      },
      twitter: {card: "summary_large_image"},
    };
  };
}

export function pageHeading(metadata, page) {
  if(page === "home") return metadata.home.title;
  return metadata.titleTemplate.replace("%s", metadata[page].title);
}
