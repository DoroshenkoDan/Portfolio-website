import {NextResponse} from 'next/server';
import {LOCALE_COOKIE, defaultLocale, hasLocale} from '@/lib/i18n/config';

function getLocale(request) {
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  if(hasLocale(chosen)) return chosen;

  const preferred = (request.headers.get('accept-language') ?? '')
    .split(',')
    .map((part) => {
      const [tag, quality] = part.trim().split(';q=');
      return {language: tag.split('-')[0].toLowerCase(), quality: quality ? Number(quality) : 1};
    })
    .sort((a, b) => b.quality - a.quality);

  return preferred.find(({language}) => hasLocale(language))?.language ?? defaultLocale;
}

export function proxy(request) {
  const {pathname} = request.nextUrl;
  if(hasLocale(pathname.split('/')[1])) return;

  request.nextUrl.pathname = `/${getLocale(request)}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // skips Next internals and files from public (anything with an extension)
  matcher: ['/((?!_next|.*\\.).*)'],
};
