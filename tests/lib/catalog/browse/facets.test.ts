import { expect, test } from 'bun:test'
import { facetGroups, filterByTags } from '@/lib/catalog/browse/facets'

const hair = [
  { facetTags: ['短发', '中分', '直发', '自然'] },
  { facetTags: ['短发', '侧分', '直发'] },
  { facetTags: ['长发', '中分', '内扣'] },
  { facetTags: ['长发', '侧分', '直发'] },
]

test('发型计数只放宽当前组，保留其他组的限制', () => {
  const { visible, counts } = filterByTags(hair, ['短发', '中分'], 'hair')
  expect(visible).toEqual([hair[0]])
  expect(Object.fromEntries(counts)).toEqual({
    短发: 1,
    长发: 1,
    中分: 1,
    侧分: 1,
    直发: 1,
    自然: 1,
  })
  const multiple = filterByTags(hair, ['短发', '长发', '侧分'], 'hair')
  expect(multiple.visible).toEqual([hair[1], hair[3]])
  expect(multiple.counts.get('中分')).toBe(2)
  expect(multiple.counts.get('直发')).toBe(2)
})

test('零结果保留能恢复匹配的同组选项，未分类标签归到其他组', () => {
  const { counts, visible } = filterByTags(hair, ['短发', '内扣'], 'hair')
  expect(visible).toEqual([])
  expect(Object.fromEntries(counts)).toEqual({ 直发: 2, 长发: 1 })
  const groups = facetGroups(hair, 'hair', 'zh')
  expect(groups.map(({ key }) => key)).toEqual(['parting', 'curl', 'other'])
  expect(groups.at(-1)?.tags).toEqual(['自然'])
})

test('姿势多选要求全部匹配，计数来自可见结果', () => {
  const items = [
    { facetTags: ['坐姿', '侧身', '托腮'] },
    { facetTags: ['侧身', '站姿'] },
    { facetTags: ['坐姿'] },
  ]
  const { visible, counts } = filterByTags(items, ['坐姿', '侧身'], 'pose')
  expect(visible).toEqual([items[0]])
  expect(Object.fromEntries(counts)).toEqual({ 坐姿: 1, 侧身: 1, 托腮: 1 })
  expect(filterByTags(items, [], 'pose').visible).toEqual(items)
  expect(facetGroups(items, 'pose', 'zh')[0].tags).toEqual([
    '坐姿',
    '侧身',
    '托腮',
    '站姿',
  ])
})
