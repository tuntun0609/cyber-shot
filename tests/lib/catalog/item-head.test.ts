import { expect, test } from 'bun:test'
import { absoluteUrl } from '@/lib/canonical'
import { catalogItemHead } from '@/lib/catalog/item-head'
import type { ItemView } from '@/lib/catalog/view'
import { pageMeta, shareImageMeta } from '@/lib/site'

function makeItem(overrides: Partial<ItemView> = {}): ItemView {
  return {
    category: 'hair',
    deprecated: false,
    gender: 'female',
    id: 42,
    imageSrc: 'https://img.portraitbase.cc/portraitbase/sample-hair.webp',
    name: '高马尾',
    promptEn: 'high ponytail',
    promptZh: '高马尾',
    tags: ['长发', '清爽'],
    thumbSrc: 'https://img.portraitbase.cc/portraitbase/sample-hair-thumb.jpg',
    ...overrides,
  }
}

test('absoluteUrl keeps remote URLs intact and resolves relative paths against the site origin', () => {
  expect(absoluteUrl('https://img.portraitbase.cc/portraitbase/a.webp')).toBe(
    'https://img.portraitbase.cc/portraitbase/a.webp'
  )
  expect(absoluteUrl('/portraitbase/a.png')).toBe(
    'https://portraitbase.cc/portraitbase/a.png'
  )
  expect(absoluteUrl('studio-notes.png')).toBe(
    'https://portraitbase.cc/studio-notes.png'
  )
})

test('shareImageMeta and pageMeta emit Open Graph and Twitter summary_large_image tags', () => {
  const imageTags = shareImageMeta({
    alt: 'preview alt',
    height: 630,
    src: '/studio-notes.png',
    width: 1200,
  })
  expect(imageTags).toContainEqual({
    content: 'https://portraitbase.cc/studio-notes.png',
    property: 'og:image',
  })
  expect(imageTags).toContainEqual({
    content: 'image/png',
    property: 'og:image:type',
  })
  expect(imageTags).toContainEqual({
    content: '1200',
    property: 'og:image:width',
  })
  expect(imageTags).toContainEqual({
    content: '630',
    property: 'og:image:height',
  })
  expect(imageTags).toContainEqual({
    content: 'preview alt',
    property: 'og:image:alt',
  })
  expect(imageTags).toContainEqual({
    content: 'summary_large_image',
    name: 'twitter:card',
  })
  expect(imageTags).toContainEqual({
    content: 'https://portraitbase.cc/studio-notes.png',
    name: 'twitter:image',
  })
  expect(imageTags).toContainEqual({
    content: 'preview alt',
    name: 'twitter:image:alt',
  })

  const meta = pageMeta('AI 绘画发型库', '描述内容')
  expect(meta).toContainEqual({ title: 'AI 绘画发型库 · PortraitBase' })
  expect(meta).toContainEqual({ content: '描述内容', name: 'description' })
  expect(meta).toContainEqual({
    content: 'AI 绘画发型库 · PortraitBase',
    property: 'og:title',
  })
  expect(meta).toContainEqual({
    content: '描述内容',
    property: 'og:description',
  })
  expect(meta).toContainEqual({
    content: 'AI 绘画发型库 · PortraitBase',
    name: 'twitter:title',
  })
  expect(meta).toContainEqual({
    content: '描述内容',
    name: 'twitter:description',
  })
})

test('catalogItemHead populates og:image, summary_large_image card and relative image fallback', () => {
  expect(catalogItemHead({})).toEqual({})

  const head = catalogItemHead({ loaderData: makeItem() })
  expect(head.links).toContainEqual({
    href: 'https://portraitbase.cc/zh/hair/42',
    rel: 'canonical',
  })
  expect(head.meta).toContainEqual({
    content: 'https://img.portraitbase.cc/portraitbase/sample-hair.webp',
    property: 'og:image',
  })
  expect(head.meta).toContainEqual({
    content: 'image/webp',
    property: 'og:image:type',
  })
  expect(head.meta).toContainEqual({
    content: 'summary_large_image',
    name: 'twitter:card',
  })
  expect(head.meta).toContainEqual({
    content: 'https://img.portraitbase.cc/portraitbase/sample-hair.webp',
    name: 'twitter:image',
  })

  const ogAlt = head.meta.find(
    (entry) => 'property' in entry && entry.property === 'og:image:alt'
  )
  const twitterAlt = head.meta.find(
    (entry) => 'name' in entry && entry.name === 'twitter:image:alt'
  )
  expect(ogAlt && 'content' in ogAlt ? ogAlt.content : '').toContain('高马尾')
  expect(twitterAlt).toEqual({
    content: ogAlt && 'content' in ogAlt ? ogAlt.content : '',
    name: 'twitter:image:alt',
  })

  const fallbackHead = catalogItemHead({
    loaderData: makeItem({
      imageSrc: '',
      thumbSrc: '/local/fallback.jpg',
    }),
  })
  expect(fallbackHead.meta).toContainEqual({
    content: 'https://portraitbase.cc/local/fallback.jpg',
    property: 'og:image',
  })
  expect(fallbackHead.meta).toContainEqual({
    content: 'image/jpeg',
    property: 'og:image:type',
  })
})
