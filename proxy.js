import {NextResponse} from 'next/server';
import {navigation} from '@/data/navigation';
import {LOCALE_COOKIE, defaultLocale, hasLocale, localizePath, stripLocale} from '@/lib/i18n/config';

const isPage = (path) => navigation.some(({href}) => href === path);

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
  const locale = pathname.split('/')[1];

  if(hasLocale(locale)) {
    if(isPage(stripLocale(pathname))) return;
    request.nextUrl.pathname = localizePath(locale, '/404');
    return NextResponse.rewrite(request.nextUrl);
  }

  request.nextUrl.pathname = `/${getLocale(request)}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // skips Next internals and files from public (anything with an extension)
  matcher: ['/((?!_next|.*\\.).*)'],
};
