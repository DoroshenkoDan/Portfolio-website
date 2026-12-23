import {contacts, home} from "@/data/contacts";
import {person} from "@/data/person";
import {localizePath} from "@/lib/i18n/config";
import {SITE_NAME, SITE_URL} from "@/lib/site";

const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const SAME_AS = ["linkedin", "telegram"];

export function homeJsonLd(locale) {
  const otherNames = Object.entries(person.name).filter(([code]) => code !== locale).map(([, name]) => name);
  const email = contacts.find(({id}) => id === "email").value;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: person.name[locale],
        alternateName: [...otherNames, person.alias],
        jobTitle: person.jobTitle[locale],
        url: SITE_URL + localizePath(locale, "/"),
        email,
        address: {"@type": "PostalAddress", addressLocality: home.city, addressCountry: home.country},
        knowsLanguage: person.languages,
        knowsAbout: person.knowsAbout,
        sameAs: [
          ...SAME_AS.map((key) => contacts.find(({id}) => id === key).href),
          person.github,
        ],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: locale,
        author: {"@id": PERSON_ID},
      },
    ],
  };
}

export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
