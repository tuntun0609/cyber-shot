import { expect, test } from 'bun:test'
import { absoluteUrl } from '@/lib/canonical'
import { catalogItemHead } from '@/lib/catalog/item-head'
import type { ItemView } from '@/lib/catalog/view'
import { pageMeta, shareImageMeta } from '@/lib/site'
import { paraglideMiddleware } from '@/paraglide/server'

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

async function localizedMeta(locale: string, item: ItemView) {
  const response = await paraglideMiddleware(
    new Request(
      `https://portraitbase.cc/${locale}/${item.category}/${item.id}`
    ),
    () => Response.json(catalogItemHead({ loaderData: item }).meta)
  )
  return response.json()
}

test('发型详情用提示词生成搜索和分享摘要，保留完整正文', async () => {
  const item = makeItem({ promptZh: '  高马尾，\n  发尾微卷。  ' })
  const meta = await localizedMeta('zh', item)
  const content =
    '高马尾， 发尾微卷。 在 PortraitBase 下载发型三视图，复制 AI 提示词。'
  expect(meta).toContainEqual({
    title: '高马尾 · 发型三视图与 AI 绘画提示词 · PortraitBase',
  })
  expect(meta).toContainEqual({ content, name: 'description' })
  expect(meta).toContainEqual({ content, property: 'og:description' })
  expect(meta).toContainEqual({ content, name: 'twitter:description' })
  expect(item.promptZh).toBe('  高马尾，\n  发尾微卷。  ')
})

test('三语超长提示词仅截断摘要，保留网站说明、完整字符和英文单词', async () => {
  const item = makeItem({
    promptEn: 'wavy ponytail '.repeat(20),
    promptJa: '毛先にカールをつけたポニーテール。'.repeat(10),
    promptZh: '发尾微卷💇'.repeat(40),
  })
  const [zh, ja, en] = await Promise.all([
    localizedMeta('zh', item),
    localizedMeta('ja', item),
    localizedMeta('en', item),
  ])
  expect(zh).toContainEqual({
    name: 'description',
    content: `${'发尾微卷💇'.repeat(13)}… 在 PortraitBase 下载发型三视图，复制 AI 提示词。`,
  })
  expect(ja).toContainEqual({
    name: 'description',
    content: `${item.promptJa?.slice(0, 66)}… PortraitBaseで髪型の三面図とAIプロンプトを公開中。`,
  })
  expect(en).toContainEqual({
    name: 'description',
    content: `${'wavy ponytail '.repeat(6)}wavy… Get three-view hair references and AI prompts on PortraitBase.`,
  })
})

test('日语提示词缺失时使用日文介绍，其他类别沿用原有标题和摘要', async () => {
  const ja = await localizedMeta(
    'ja',
    makeItem({ names: { ja: 'ポニーテール' } })
  )
  expect(ja).toContainEqual({
    content:
      '「ポニーテール」のAIイラスト・人物生成向け参考画像を確認・ダウンロードできます。制作に使える中国語・英語のAIプロンプト付き。',
    name: 'description',
  })
  const pose = await localizedMeta(
    'zh',
    makeItem({ category: 'pose', name: '托腮' })
  )
  expect(pose).toContainEqual({
    title: '托腮 · 动作参考图与 AI 提示词 · PortraitBase',
  })
  expect(pose).toContainEqual({
    content:
      '查看「托腮」的 AI 绘画与人物写真参考图，支持下载高清原图并一键复制中英文 AI 人像提示词。',
    name: 'description',
  })
})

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

test('详情和搜索、分享摘要优先使用当前语言介绍，日语无需先有提示词', async () => {
  const item = makeItem({
    descriptionZh: '  高马尾，\n  发尾轻盈。 ',
    descriptionJa: '毛先が軽いポニーテール。',
    descriptionEn: 'A high ponytail with airy ends.',
  })
  await Promise.all(
    [
      ['zh', '高马尾， 发尾轻盈。'],
      ['ja', '毛先が軽いポニーテール。'],
      ['en', 'A high ponytail with airy ends.'],
    ].map(async ([locale, lead]) => {
      const meta = await localizedMeta(locale, item)
      const content = expect.stringContaining(lead)
      expect(meta).toContainEqual({ name: 'description', content })
      expect(meta).toContainEqual({ property: 'og:description', content })
      expect(meta).toContainEqual({ name: 'twitter:description', content })
    })
  )
})

test('缺译和空白介绍不借用其他语言，保留原提示词或默认摘要，姿势不展示发型介绍', async () => {
  const item = makeItem({ descriptionZh: '仅中文', descriptionEn: '  \n ' })
  await Promise.all(
    ['en', 'ja'].map(async (locale) => {
      expect(await localizedMeta(locale, item)).toEqual(
        await localizedMeta(locale, makeItem())
      )
    })
  )
  expect(await localizedMeta('zh', { ...item, category: 'pose' })).toEqual(
    await localizedMeta('zh', makeItem({ category: 'pose' }))
  )
})
