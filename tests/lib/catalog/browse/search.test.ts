import { expect, test } from 'bun:test'
import {
  HAIR_VIEWS,
  orderHair,
  readFilters,
  writeFilters,
} from '@/lib/catalog/browse/search'

test('发型排序独立于筛选，不改变默认顺序，历史素材按编号打破时间并列', () => {
  const items = [
    { id: 1, createdAt: 20, likeCount: 1 },
    { id: 2, createdAt: 0, likeCount: 5 },
    { id: 3, createdAt: 0, likeCount: 2 },
  ]
  expect(orderHair(items, 'popular').map((item) => item.id)).toEqual([2, 3, 1])
  expect(orderHair(items, 'newest').map((item) => item.id)).toEqual([1, 3, 2])
  expect(orderHair(items, 'flat').map((item) => item.id)).toEqual([1, 2, 3])
  for (const view of HAIR_VIEWS) {
    const filters = readFilters({ v: view, q: '刘海', t: 'id:2', g: 'female' })
    expect(filters.view).toBe(view)
    expect(readFilters(writeFilters(filters))).toEqual(filters)
  }
  expect(readFilters({ v: 'invalid' }).view).toBe('grouped')
})
