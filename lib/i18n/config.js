export const locales = ['uk', 'en'];

export const defaultLocale = 'en';

export const localeNames = {uk: 'Українська', en: 'English'};

export const LOCALE_COOKIE = 'locale';

export const hasLocale = (locale) => locales.includes(locale);

export function localizePath(locale, href) {
  return href === '/' ? `/${locale}` : `/${locale}${href}`;
}

export function stripLocale(pathname) {
  const [, first, ...rest] = pathname.split('/');
  return hasLocale(first) ? `/${rest.join('/')}` : pathname;
}
