import {lang} from 'next/root-params';
import {notFound} from 'next/navigation';
import {hasLocale} from './config';

const dictionaries = {
  uk: () => import('./dictionaries/uk.json').then((module) => module.default),
  en: () => import('./dictionaries/en.json').then((module) => module.default),
};

export async function getDictionary() {
  const locale = await lang();
  if(!hasLocale(locale)) notFound();
  return dictionaries[locale]();
}
