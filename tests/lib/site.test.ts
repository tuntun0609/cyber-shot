import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { canonicalUrl, SITE_DOMAIN } from '@/lib/canonical'
import { SITE_NAME, WEBSITE_SCRIPT } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { locales } from '@/paraglide/runtime'

test('localized homepages identify one website at the canonical root', () => {
  expect(WEBSITE_SCRIPT.type).toBe('application/ld+json')
  expect(JSON.parse(WEBSITE_SCRIPT.children)).toEqual({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'PortraitBase',
    url: 'https://portraitbase.cc/',
  })
})

test('robots.txt advertises only the canonical PortraitBase sitemap', () => {
  const robots = readFileSync(
    new URL('../../public/robots.txt', import.meta.url),
    'utf8'
  )
  const sitemap = canonicalUrl('sitemap.xml')
  expect(sitemap).toBe('https://portraitbase.cc/sitemap.xml')
  expect(robots.match(/^Sitemap:.*$/gimu)).toEqual([`Sitemap: ${sitemap}`])
})

for (const locale of locales) {
  test(`${locale} home and privacy copy use the new brand and domain`, () => {
    const privacy = m.privacy_intro(
      { site: SITE_NAME, domain: SITE_DOMAIN },
      { locale }
    )
    expect(privacy).toContain('portraitbase.cc')
    for (const text of [
      m.index_({ v0: SITE_NAME }, { locale }),
      m.index_share_image_alt({ site: SITE_NAME }, { locale }),
      privacy,
    ]) {
      expect(text).toContain('PortraitBase')
      expect(text).not.toContain('Cyber Shot')
      expect(text).not.toContain('cyber-shot.tuntun.site')
    }
  })
}
