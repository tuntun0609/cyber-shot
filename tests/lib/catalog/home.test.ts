import { expect, test } from 'bun:test'
import { hairFacetTags } from '@/lib/catalog/hair-facets'
import {
  homeSearchTerms,
  homeSection,
  isHomeItem,
  pickPortraits,
} from '@/lib/catalog/home'
import { matchesItemQuery } from '@/lib/catalog/search'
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

test('精选按预定顺序展示，过滤下架和非公开分类，并从同类补位', () => {
  const items = [
    resource(1),
    resource(2),
    resource(3),
    resource(22, { deprecated: true }),
    resource(30),
    resource(36, { category: 'pose' }),
    resource(39, { category: 'pose' }),
    resource(50, { category: 'body' }),
  ]
  expect(items.filter(isHomeItem).map((item) => item.id)).toEqual([
    1, 2, 3, 30, 36, 39,
  ])
  const hair = homeSection('hair', items)
  expect(hair.count).toBe(4)
  expect(hair.items.map((item) => item.id)).toEqual([2, 30, 1])
  expect(homeSection('pose', items).items.map((item) => item.id)).toEqual([
    39, 36,
  ])
  expect(homeSection('pose', [])).toEqual({ items: [], count: 0 })
})

test('画廊顺序不受返回顺序影响，缺少案例时跳过，不混入其他图片或重复素材', () => {
  const items = [
    resource(80),
    resource(64),
    resource(2, { deprecated: true }),
    resource(1),
  ]
  const cases = [
    { id: 2, itemId: 1, image: 'unrelated.jpg' },
    { id: 15, itemId: 2, image: 'deprecated.jpg' },
    { id: 11, itemId: 64, image: 'braids.jpg' },
    { id: 4, itemId: 64, image: 'duplicate.jpg' },
    { id: 10, itemId: 80, image: 'ponytail.jpg' },
  ]
  expect(pickPortraits(items, cases).map((row) => row.image)).toEqual([
    'ponytail.jpg',
    'braids.jpg',
  ])
  expect(pickPortraits(items, [])).toEqual([])
})

test('首页和素材库的搜索都支持中英日名称、发长别名和提示词组合', () => {
  const item = resource(2)
  const matches = (query: string) =>
    matchesItemQuery(item, query, hairFacetTags(item.tags))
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
