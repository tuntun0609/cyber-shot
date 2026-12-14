import { beforeEach, expect, mock, test } from 'bun:test'
import type { Db } from '@/db'
import { createDb } from '@/db'
import { catalogItems, itemTranslations } from '@/db/schema'
import {
  CATALOG_CACHE_TTL,
  clearCatalogCache,
  getCachedCatalogViews,
  readCachedItemTranslations,
} from '@/lib/catalog/catalog-cache.server'
import type { BrowseItemView, ItemView } from '@/lib/catalog/view'
import { createTestPlatform, migrate } from '../../db/platform'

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

const row = {
  category: 'hair',
  gender: 'any',
  id: 1,
  image: '/image',
  name: '发型',
  promptEn: 'hair',
  promptZh: '发型',
  tags: ['短发'],
  thumb: '/thumb',
} as const

test('列表缓存有效且标签一致时复用缓存译文，不访问 D1', async () => {
  const cachedView = {
    id: 1,
    names: { en: 'Cached' },
    tagEntries: [{ en: 'Short', id: 1, zh: '短发' }],
    tags: ['短发'],
  } as BrowseItemView
  await getCachedCatalogViews(() => Promise.resolve([cachedView]), 0)
  const item = { ...row, deprecated: false, likeCount: 0 } as never
  expect(await readCachedItemTranslations({} as Db, item, 1)).toEqual({
    names: cachedView.names,
    tagEntries: cachedView.tagEntries,
  })
})

test('缓存未就绪、过期、不含素材或标签已变更时读取快照，且不触发全量加载', async () => {
  const proxy = await createTestPlatform()
  try {
    const { DB } = proxy.env
    await migrate(DB)
    const db = createDb(DB)
    await db.insert(catalogItems).values(row)
    await db
      .insert(itemTranslations)
      .values({ itemId: 1, locale: 'en', name: 'Fresh' })
    const [item] = await db.select().from(catalogItems)
    const fresh = { en: 'Fresh' }

    expect((await readCachedItemTranslations(db, item, 0)).names).toEqual(fresh)
    const load = mock(() =>
      Promise.resolve([
        { id: 1, names: {}, tagEntries: [], tags: ['长发'] },
      ] as unknown as BrowseItemView[])
    )
    await getCachedCatalogViews(load, 0)
    expect((await readCachedItemTranslations(db, item, 1)).names).toEqual(fresh)
    expect(
      (await readCachedItemTranslations(db, { ...item, id: 2 }, 1)).names
    ).toEqual({})
    expect(
      (await readCachedItemTranslations(db, item, CATALOG_CACHE_TTL)).names
    ).toEqual(fresh)
    expect(load).toHaveBeenCalledTimes(1)
  } finally {
    await proxy.dispose()
  }
})
