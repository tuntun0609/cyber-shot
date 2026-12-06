import { getLocale } from '@/paraglide/runtime'
import type { Locale } from './i18n/routing'
import { LANGUAGE_TAG, LOCALES } from './i18n/routing'

const SITE_ORIGIN = 'https://cyber-shot.tuntun.site'

type PathSegment = string | number

export function canonicalUrl(...segments: PathSegment[]) {
  return `${SITE_ORIGIN}/${segments.map(encodeURIComponent).join('/')}`
}

export function absoluteUrl(src: string) {
  return new URL(src, SITE_ORIGIN).toString()
}

export function localeLinks(
  locale: Locale,
  available: readonly Locale[],
  ...segments: PathSegment[]
) {
  return [
    { href: canonicalUrl(locale, ...segments), rel: 'canonical' },
    ...available.map((lang) => ({
      href: canonicalUrl(lang, ...segments),
      rel: 'alternate',
      hrefLang: LANGUAGE_TAG[lang],
    })),
  ]
}
export function canonicalLinks(...segments: PathSegment[]) {
  return localeLinks(getLocale(), LOCALES, ...segments)
}
