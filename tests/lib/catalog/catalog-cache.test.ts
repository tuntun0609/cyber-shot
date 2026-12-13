import { beforeEach, expect, mock, test } from 'bun:test'
import {
  CATALOG_CACHE_TTL,
  clearCatalogCache,
  getCachedCatalogViews,
} from '@/lib/catalog/catalog-cache.server'
import type { ItemView } from '@/lib/catalog/view'

const views = [{ id: 1 }] as ItemView[]

beforeEach(clearCatalogCache)

test('有效期内复用同一次加载，过期后重新加载', async () => {
  const load = mock(() => Promise.resolve(views))
  const [first, second] = await Promise.all([
    getCachedCatalogViews(load, 0),
    getCachedCatalogViews(load, CATALOG_CACHE_TTL - 1),
  ])
  expect(first).toBe(views)
  expect(second).toBe(views)
  expect(load).toHaveBeenCalledTimes(1)
  await getCachedCatalogViews(load, CATALOG_CACHE_TTL)
  expect(load).toHaveBeenCalledTimes(2)
})

test('加载失败不缓存，清除后重新加载', async () => {
  const failing = mock(() => Promise.reject(new Error('D1 不可用')))
  expect(getCachedCatalogViews(failing, 0)).rejects.toThrow('D1 不可用')
  await Promise.resolve()
  const load = mock(() => Promise.resolve(views))
  expect(await getCachedCatalogViews(load, 1)).toBe(views)
  clearCatalogCache()
  await getCachedCatalogViews(load, 2)
  expect(load).toHaveBeenCalledTimes(2)
})
