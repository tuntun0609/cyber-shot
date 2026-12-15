import { expect, test } from 'bun:test'
import { matchesItemQuery } from '@/lib/catalog/browse/search'
import {
  homeSearchTerms,
  homeTitlePhotos,
  isHomeItem,
} from '@/lib/catalog/home'
import { gallery, libraries, titlePhotos } from '@/lib/catalog/home-data'
import type { BrowseItemView } from '@/lib/catalog/view'

function resource(
  id: number,
  values: Partial<BrowseItemView> = {}
): BrowseItemView {
  return {
    category: 'hair',
    deprecated: false,
    gender: 'any',
    id,
    imageSrc: '/hair.jpg',
    likeCount: 0,
    name: '波波头',
    names: { en: 'Bob', ja: 'ボブ' },
    promptEn: 'Straight bangs',
    promptZh: '黑色齐刘海',
    tags: ['齐颈'],
    thumbSrc: '/thumb.jpg',
    ...values,
  }
}

test('首页精选与画廊按固定顺序展示，静态配置不包含提示词或点赞数', () => {
  expect(libraries.hair.items.map((item) => item.id)).toEqual([33, 59, 111, 66])
  expect(libraries.pose.items.map((item) => item.id)).toEqual([49, 39, 55, 136])
  expect(gallery.map(({ item }) => item.id)).toEqual([
    80, 106, 64, 2, 59, 111, 22, 33, 66, 95,
  ])
  for (const cover of libraries.hair.items) {
    expect(gallery.some(({ item }) => item.id === cover.id)).toBe(true)
  }
  const cards = [...libraries.hair.items, ...libraries.pose.items]
  for (const item of [...cards, ...gallery.map((row) => row.item)]) {
    expect(item.names?.en).toBeTruthy()
    expect(item.names?.ja).toBeTruthy()
    expect(item).not.toHaveProperty('promptZh')
    expect(item).not.toHaveProperty('likeCount')
  }
  const sources = [
    ...cards.map((item) => item.thumbSrc),
    ...titlePhotos.map((photo) => photo.imageSrc),
  ]
  for (const src of sources) {
    expect(src.startsWith('https://img.portraitbase.cc/portraitbase/')).toBe(
      true
    )
  }
})

test('首页搜索只展示发型和姿势类别', () => {
  const items = [
    resource(1),
    resource(3, { category: 'body' }),
    resource(4, { category: 'pose' }),
  ]
  expect(items.filter(isHomeItem).map((item) => item.id)).toEqual([1, 4])
})

test('首页和素材库的搜索都支持中英日名称、发长别名和提示词组合', () => {
  const item = resource(2)
  const matches = (query: string) => matchesItemQuery(item, query)
  expect(matches('短发 Bob 刘海')).toBe(true)
  expect(matches('  ボブ  BANGS  ')).toBe(true)
  expect(matches('Bob 坐姿')).toBe(false)
})

test('翻译缺失时，也能通过其他语言的快捷词找到原版素材', () => {
  expect(homeSearchTerms('座り', 'ja')).toEqual(['座り', '坐姿'])
  expect(homeSearchTerms('BRAIDS', 'en')).toEqual(['BRAIDS', '编发'])
  expect(homeSearchTerms('短发', 'zh')).toEqual(['短发'])
  expect(homeSearchTerms('short bob', 'en')).toEqual(['short bob'])
})

test('标题按指定顺序叠放成图，三种语言的快捷词都能切换到对应素材', () => {
  const ids = (query: string) =>
    homeTitlePhotos(query, 'zh').map(({ id }) => id)
  expect(ids('')).toEqual([2, 106, 22])
  expect(ids('短发')).toEqual([2, 106, 80])
  expect(ids('木马卷')).toEqual([2, 22, 80])
  expect(ids('编发')).toEqual([2, 66, 64])
  expect(homeTitlePhotos('Braids', 'en')[1].id).toBe(66)
  expect(homeTitlePhotos('座り', 'ja')[1]).toMatchObject({ id: 36, pose: true })
  expect(homeTitlePhotos('托颊', 'zh')[1]).toMatchObject({ id: 46, pose: true })
  expect(ids('普通查询')).toEqual([2, 106, 22])
})
