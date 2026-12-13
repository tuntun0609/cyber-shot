import { LEGACY_LOCALE_COOKIE } from '@/lib/legacy-storage'

export const LOCALES = ['zh', 'ja', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const LANGUAGE_TAG = { zh: 'zh-CN', ja: 'ja', en: 'en' } as const
export const LANGUAGE_NAME = { zh: '简体中文', ja: '日本語', en: 'English' }
export const LOCALE_COOKIE = 'portraitbase_locale'
const PUBLIC_PATH =
  /^\/(?:hair|body|pose|catalog-modal|blog|likes|privacy|sign-in|tools)(?:\/|$)/u
const SIGN_IN_PATH = /^\/sign-in(?:\/|$)/u
const ADMIN_PATH = /^\/admin(?:\/|$)/u
const LOCALE_PREFIX = /^\/(?:zh|ja|en)(?=\/|$)/u

export function pathLocale(path: string) {
  const [, first] = path.split('/')
  return LOCALES.find((locale) => locale === first)
}

export function unprefix(path: string) {
  return path.replace(LOCALE_PREFIX, '') || '/'
}

export function localizedPath(path: string, locale: Locale) {
  const bare = unprefix(path)
  return bare === '/' ? `/${locale}` : `/${locale}${bare}`
}

export function isPublicPath(path: string) {
  return path === '/' || PUBLIC_PATH.test(path)
}

export function publicReturnTo(value: string | undefined, locale: Locale) {
  const home = localizedPath('/', locale)
  if (
    !value?.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return home
  }
  const url = new URL(value, 'https://app.invalid')
  const path = unprefix(url.pathname)
  if (
    url.origin !== 'https://app.invalid' ||
    !isPublicPath(path) ||
    SIGN_IN_PATH.test(path)
  ) {
    return home
  }
  return `${localizedPath(path, pathLocale(url.pathname) ?? locale)}${url.search}${url.hash}`
}

export function entryLocale(headers: Headers): Locale {
  const cookies = headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
  for (const name of [LOCALE_COOKIE, LEGACY_LOCALE_COOKIE]) {
    const saved = LOCALES.find((locale) =>
      cookies?.includes(`${name}=${locale}`)
    )
    if (saved) {
      return saved
    }
  }
  const accepted = (headers.get('accept-language') ?? '')
    .split(',')
    .map((entry) => {
      const [tag, q = 'q=1'] = entry.trim().toLowerCase().split(';')
      return {
        language: tag.split('-')[0],
        weight: Number(q.trim().slice(2)),
      }
    })
    .sort((a, b) => b.weight - a.weight)
  for (const { language, weight } of accepted) {
    const locale = LOCALES.find((value) => value === language)
    if (weight > 0 && locale) {
      return locale
    }
  }
  return 'zh'
}

export function legacyRedirect(request: Request) {
  const url = new URL(request.url)
  if (!['HEAD', 'GET'].includes(request.method)) {
    return
  }
  if (pathLocale(url.pathname) && ADMIN_PATH.test(unprefix(url.pathname))) {
    url.pathname = unprefix(url.pathname)
    return Response.redirect(url.href, 308)
  }
  if (!isPublicPath(url.pathname)) {
    return
  }
  const home = url.pathname === '/'
  // The unprefixed sign-in page historically targeted the admin dashboard.
  if (
    SIGN_IN_PATH.test(url.pathname) &&
    !url.searchParams.has('redirect_url')
  ) {
    url.searchParams.set('redirect_url', '/admin')
  }
  url.pathname = localizedPath(
    url.pathname,
    home ? entryLocale(request.headers) : 'zh'
  )
  const headers = new Headers({ Location: url.href })
  if (home) {
    headers.set('Vary', 'Cookie, Accept-Language')
    headers.set('Cache-Control', 'private, no-store')
  }
  return new Response(null, { status: home ? 302 : 308, headers })
}
