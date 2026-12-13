import { expect, test } from 'bun:test'
import {
  LOCALE_COOKIE,
  legacyRedirect,
  localizedPath,
  pathLocale,
  publicReturnTo,
  unprefix,
} from '@/lib/i18n/routing'
import { LOCALE_EVENT } from '@/lib/i18n/use-locale'

const origin = 'https://example.test'
function visit(path: string, headers: Record<string, string> = {}) {
  return legacyRedirect(new Request(new URL(path, origin), { headers }))
}

test('language selection prefers the new cookie while accepting the old cookie', () => {
  expect(LOCALE_EVENT).toBe('portraitbase:locale')
  expect(LOCALE_COOKIE).toBe('portraitbase_locale')
  for (const cookie of [
    'portraitbase_locale=ja',
    'cyber_locale=en; portraitbase_locale=ja',
    'portraitbase_locale=ja; cyber_locale=zh',
    'portraitbase_locale=invalid; cyber_locale=ja',
  ]) {
    expect(visit('/', { cookie })?.headers.get('Location')).toBe(`${origin}/ja`)
  }
})

test('only the bare home negotiates language; explicit links and infrastructure bypass negotiation', () => {
  const browser = { 'accept-language': 'fr, ja-JP;q=0.9, en;q=0.5' }
  expect(visit('/', browser)?.headers.get('Location')).toBe(`${origin}/ja`)
  expect(
    visit('/', { ...browser, cookie: 'cyber_locale=en' })?.headers.get(
      'Location'
    )
  ).toBe(`${origin}/en`)
  expect(
    visit('/', { 'accept-language': 'ja;q=0' })?.headers.get('Location')
  ).toBe(`${origin}/zh`)
  expect(visit('/', browser)?.headers.get('Cache-Control')).toContain(
    'no-store'
  )
  const redirect = visit('/hair/12?t=short', browser)
  expect(redirect?.status).toBe(308)
  expect(redirect?.headers.get('Location')).toBe(`${origin}/zh/hair/12?t=short`)
  for (const path of [
    '/en/hair',
    '/ja',
    '/assets/file.js',
    '/sitemap.xml',
    '/admin',
    '/api/hair-image/12',
  ]) {
    expect(visit(path, browser)).toBeUndefined()
  }
  expect(localizedPath('/ja/pose/42', 'en')).toBe('/en/pose/42')
  expect(unprefix('/enough/test')).toBe('/enough/test')
  expect(pathLocale('/ja/pose')).toBe('ja')
})

test('localized visitor sign-in and legacy admin sign-in keep separate destinations', () => {
  expect(visit('/sign-in')?.headers.get('Location')).toBe(
    `${origin}/zh/sign-in?redirect_url=%2Fadmin`
  )
  expect(visit('/ja/admin/tags')?.headers.get('Location')).toBe(
    `${origin}/admin/tags`
  )
  expect(publicReturnTo('/en/hair/2?q=nice#photo', 'ja')).toBe(
    '/en/hair/2?q=nice#photo'
  )
  expect(publicReturnTo('/likes', 'ja')).toBe('/ja/likes')
  for (const target of [
    undefined,
    '//external.example/likes',
    '/ja/sign-in',
    '/admin',
    '/assets/image.png',
  ]) {
    expect(publicReturnTo(target, 'en')).toBe('/en')
  }
})
