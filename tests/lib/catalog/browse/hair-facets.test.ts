import { expect, test } from 'bun:test'
import { filterByTags } from '@/lib/catalog/browse/facets'
import {
  hairFacetTags,
  normalizeHairFilterTags,
} from '@/lib/catalog/browse/hair-facets'
import { itemCardTagLine } from '@/lib/catalog/view'

test('每款发型按主要长度归入一类，保留其他特征，不猜测缺失的发长', () => {
  expect(hairFacetTags(['超短发', '圆寸', '短发'])).toEqual(['短发', '圆寸'])
  expect(hairFacetTags(['齐肩', '锁骨发', '短发', '直发'])).toEqual([
    '中长发',
    '直发',
  ])
  expect(hairFacetTags(['长发', '中长发'])).toEqual(['长发'])
  expect(hairFacetTags(['盘发'])).toEqual(['盘发'])
})

test('旧筛选合并同义发长，跨发长多选仍与其他特征组合', () => {
  const selected = normalizeHairFilterTags(['齐耳', '下巴', '锁骨发', '中分'])
  expect(selected).toEqual(['短发', '中长发', '中分'])
  const matches = (tags: string[]) =>
    filterByTags([{ facetTags: hairFacetTags(tags) }], selected, 'hair').visible
      .length > 0
  expect(matches(['超短发', '中分'])).toBe(true)
  expect(matches(['齐肩', '中分'])).toBe(true)
  expect(matches(['齐颈', '侧分'])).toBe(false)
  expect(matches(['长发', '中分'])).toBe(false)
})

test('卡片无需素材带有新类别的翻译也能显示本地化发长', () => {
  expect(itemCardTagLine({ category: 'hair', tags: ['锁骨发'] }, 'ja')).toBe(
    'ミディアム'
  )
})
