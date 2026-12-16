import { expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { createDb } from '@/db'
import {
  catalogItems,
  itemTranslations,
  recommendationSnapshots,
} from '@/db/schema'
import {
  CATALOG_CACHE_TTL,
  readCachedTranslator,
} from '@/lib/catalog/catalog-cache.server'
import {
  getSimilarItems,
  refreshRecommendations,
} from '@/lib/catalog/recommendation-snapshots.server'
import { createTestPlatform, migrate, migrationFiles } from '../../db/platform'

const item = {
  category: 'hair',
  gender: 'any',
  name: '短发',
  promptZh: '测试',
  promptEn: 'test',
  image: '/image',
  thumb: '/thumb',
  deprecated: false,
} as const
function hair(id: number) {
  return { ...item, id, tags: ['短发', '内扣'] }
}

test('迁移回填分类快照，并发只补算一次，缓存过期按主键仅读一行，推荐复用详情译文', async () => {
  const proxy = await createTestPlatform()
  const { DB } = proxy.env
  const db = createDb(DB)
  try {
    const index = migrationFiles.indexOf('0015_recommendation_snapshots.sql')
    expect(index).toBeGreaterThan(0)
    await migrate(DB, migrationFiles.slice(0, index))
    await db
      .insert(catalogItems)
      .values(Array.from({ length: 6 }, (_, i) => hair(i + 1)))
    await db.insert(catalogItems).values([
      { ...hair(7), deprecated: true },
      { ...hair(8), category: 'pose' },
      { ...hair(9), category: 'body' },
    ])
    await db
      .insert(itemTranslations)
      .values({ itemId: 2, locale: 'ja', name: 'ショート' })
    await migrate(DB, migrationFiles.slice(index))
    const queries: string[] = []
    const measured = createDb({
      prepare(query: string) {
        queries.push(query)
        return DB.prepare(query)
      },
    } as D1Database)
    const [first, second] = await Promise.all([
      getSimilarItems(measured, hair(1), 0),
      getSimilarItems(measured, hair(2), 1),
    ])
    expect(first.map((card) => card.id)).toEqual([2, 3, 4, 5])
    expect(second.map((card) => card.id)).toEqual([1, 3, 4, 5])
    expect(queries).toHaveLength(2)
    expect(queries[1].toLowerCase().startsWith('update ')).toBe(true)
    const guardedUpdate = DB.prepare(queries[1])
    const [snapshot] = await db
      .select()
      .from(recommendationSnapshots)
      .where(eq(recommendationSnapshots.id, 1))
    expect(Object.keys(JSON.parse(snapshot.cards))).toHaveLength(6)
    expect(JSON.parse(snapshot.related ?? '{}')['1']).toEqual([2, 3, 4, 5, 6])
    queries.length = 0
    await getSimilarItems(measured, hair(3), CATALOG_CACHE_TTL - 1)
    await getSimilarItems(measured, { ...hair(7), deprecated: true })
    await getSimilarItems(measured, { ...hair(9), category: 'body' })
    expect(queries).toHaveLength(0)
    const cold = await getSimilarItems(measured, hair(1), CATALOG_CACHE_TTL)
    expect(cold).toEqual(first)
    expect(queries).toHaveLength(1)
    const { meta } = await DB.prepare(queries[0]).bind(1).all()
    expect(meta.rows_read).toBe(1)
    expect(meta.rows_written).toBe(0)
    const [row] = await db
      .select()
      .from(catalogItems)
      .where(eq(catalogItems.id, 1))
    const translate = await readCachedTranslator(db, row)
    expect(cold.map(translate)[0].names).toEqual({ ja: 'ショート' })
    // 另一实例迟到的计算结果既不能重复写入，也不能覆盖更新后的卡片版本。
    const stale = guardedUpdate.bind('{}', 1, snapshot.revision)
    expect((await stale.all()).meta.rows_written).toBe(0)
    await db
      .update(catalogItems)
      .set({ deprecated: true })
      .where(eq(catalogItems.id, 2))
    expect((await stale.all()).meta.rows_written).toBe(0)
    const fresh = await getSimilarItems(
      measured,
      hair(1),
      2 * CATALOG_CACHE_TTL
    )
    expect(fresh.map((card) => card.id)).toEqual([3, 4, 5, 6])
  } finally {
    await refreshRecommendations(db, 'hair', false)
    await proxy.dispose()
  }
})

test('增量维护卡片，只有影响排名的编辑才失效，其他分类不变', async () => {
  const proxy = await createTestPlatform()
  const { DB } = proxy.env
  const db = createDb(DB)
  try {
    await migrate(DB)
    await db
      .insert(catalogItems)
      .values([hair(1), hair(2), { ...hair(3), category: 'pose' }])
    const read = async (id = 1) =>
      (
        await db
          .select()
          .from(recommendationSnapshots)
          .where(eq(recommendationSnapshots.id, id))
      )[0]
    await refreshRecommendations(db, 'hair')
    const before = await read()
    const pose = await read(2)
    expect(before.related).not.toBeNull()
    const target = eq(catalogItems.id, 2)
    await db
      .update(catalogItems)
      .set({ likeCount: 2, promptZh: '仅改提示词', tags: hair(2).tags })
      .where(target)
    await db
      .insert(itemTranslations)
      .values({ itemId: 2, locale: 'en', name: 'Short' })
    expect(await read()).toEqual(before)
    await db
      .update(catalogItems)
      .set({ name: '新名', thumb: '/new', thumbAspectRatio: 0.6 })
      .where(target)
    expect((await read()).related).toBe(before.related)
    await refreshRecommendations(db, 'hair', false)
    expect((await getSimilarItems(db, hair(1)))[0]).toMatchObject({
      name: '新名',
      thumb: '/new',
      thumbAspectRatio: 0.6,
    })
    await db
      .update(catalogItems)
      .set({ tags: ['长发'] })
      .where(target)
    expect((await read()).related).toBeNull()
    await refreshRecommendations(db, 'hair')
    expect(await getSimilarItems(db, hair(1))).toEqual([])
    await db.update(catalogItems).set({ deprecated: true }).where(target)
    expect(JSON.parse((await read()).cards)['2']).toBeUndefined()
    await db
      .update(catalogItems)
      .set({ deprecated: false, tags: hair(2).tags })
      .where(target)
    await refreshRecommendations(db, 'hair')
    expect(await getSimilarItems(db, hair(1))).toHaveLength(1)
    await db.delete(catalogItems).where(target)
    expect(JSON.parse((await read()).cards)['2']).toBeUndefined()
    expect(await read(2)).toEqual(pose)
    await db
      .update(catalogItems)
      .set({ category: 'pose' })
      .where(eq(catalogItems.id, 1))
    expect(JSON.parse((await read()).cards)).toEqual({})
    expect(Object.keys(JSON.parse((await read(2)).cards))).toEqual(['1', '3'])
  } finally {
    await refreshRecommendations(db, 'hair', false)
    await proxy.dispose()
  }
})
