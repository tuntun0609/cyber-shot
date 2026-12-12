import { expect, test } from 'bun:test'
import { canonicalLinks } from '@/lib/canonical'
import { fieldLabel } from '@/lib/prompt/ui-label'
import { getLocale, locales } from '@/paraglide/runtime'
import { paraglideMiddleware } from '@/paraglide/server'

test('overlapping SSR requests keep their own messages, canonical and alternate URLs', async () => {
  const barrier = Promise.withResolvers<void>()
  let entered = 0
  const responses = await Promise.all(
    locales.map((locale) =>
      paraglideMiddleware(
        new Request(`https://example.test/${locale}/tools/prompt`),
        async () => {
          entered += 1
          if (entered === locales.length) {
            barrier.resolve()
          }
          await barrier.promise
          return Response.json({
            locale: getLocale(),
            subject: fieldLabel('主体'),
            links: canonicalLinks('tools', 'prompt'),
          })
        }
      )
    )
  )
  const labels = { en: 'Subject', zh: '主体', ja: '被写体' }
  const payloads = await Promise.all(
    responses.map((response) => response.json())
  )
  for (const [i, data] of payloads.entries()) {
    const locale = locales[i]
    expect(data.locale).toBe(locale)
    expect(data.subject).toBe(labels[locale])
    expect(data.links[0]).toEqual({
      href: `https://portraitbase.cc/${locale}/tools/prompt`,
      rel: 'canonical',
    })
    const alternates = data.links.slice(1)
    expect(alternates).toHaveLength(3)
    for (const lang of ['zh', 'ja', 'en']) {
      expect(alternates).toContainEqual({
        href: `https://portraitbase.cc/${lang}/tools/prompt`,
        hrefLang: lang === 'zh' ? 'zh-CN' : lang,
        rel: 'alternate',
      })
    }
  }
})
