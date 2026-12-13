import { afterAll, beforeAll, expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import type { Db } from '@/db'
import { createDb } from '@/db'
import {
  catalogCases,
  catalogItemLikes,
  catalogItems,
  catalogTags,
  itemTags,
  itemTranslations,
} from '@/db/schema'
import { deleteCatalogItem } from '@/lib/admin/item-store.server'
import type { TestPlatform } from '../../db/platform'
import { createTestPlatform, migrate } from '../../db/platform'

let proxy: TestPlatform | undefined
let db: Db

const fields = {
  gender: 'any',
  image: 'portraitbase/shared.webp',
  name: '测试素材',
  promptEn: 'test',
  promptZh: '测试',
  thumb: 'portraitbase/shared.webp',
} as const

beforeAll(async () => {
  proxy = await createTestPlatform()
  await migrate(proxy.env.DB)
  db = createDb(proxy.env.DB)
})

afterAll(async () => {
  await proxy?.dispose()
})

test('直接删除上架素材，级联删除其关联记录，保留共用标签、图片和其他素材的记录', async () => {
  const shared = { ...fields, tags: ['日常'] }
  const [target, other] = await db
    .insert(catalogItems)
    .values([
      { ...shared, category: 'pose' },
      { ...shared, category: 'hair' },
    ])
    .returning({ category: catalogItems.category, id: catalogItems.id })
  const ids = [target.id, other.id]
  await db.batch([
    db
      .insert(catalogCases)
      .values(ids.map((itemId) => ({ itemId, image: fields.image }))),
    db
      .insert(itemTranslations)
      .values(
        ids.map((itemId) => ({ itemId, locale: 'en' as const, name: 'Test' }))
      ),
    db.insert(catalogItemLikes).values(
      ids.map((itemId) => ({
        itemId,
        userId: 'reader',
        createdAt: new Date(),
      }))
    ),
  ])

  await expect(deleteCatalogItem(db, target)).resolves.toEqual({
    id: target.id,
  })
  expect(
    await db
      .select({ id: catalogItems.id, image: catalogItems.image })
      .from(catalogItems)
  ).toEqual([{ id: other.id, image: fields.image }])
  const related = [catalogCases, itemTranslations, itemTags, catalogItemLikes]
  const rows = await Promise.all(
    related.map((table) => db.select({ itemId: table.itemId }).from(table))
  )
  for (const records of rows) {
    expect(records).toEqual([{ itemId: other.id }])
  }
  expect(await db.$count(catalogTags, eq(catalogTags.zh, '日常'))).toBe(1)
})

test('类别不匹配不误删，已下架素材可删除，重复删除报错且 id 不复用', async () => {
  const [target] = await db
    .insert(catalogItems)
    .values({ ...fields, category: 'body', deprecated: true })
    .returning({ category: catalogItems.category, id: catalogItems.id })
  await expect(
    deleteCatalogItem(db, { ...target, category: 'pose' })
  ).rejects.toThrow('不存在')
  await expect(deleteCatalogItem(db, target)).resolves.toEqual({
    id: target.id,
  })
  await expect(deleteCatalogItem(db, target)).rejects.toThrow('不存在')
  const [next] = await db
    .insert(catalogItems)
    .values({ ...fields, category: 'body' })
    .returning({ id: catalogItems.id })
  expect(next.id).toBeGreaterThan(target.id)
})
