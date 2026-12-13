import { afterAll, beforeAll, expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import type { Db } from '@/db'
import { createDb } from '@/db'
import { catalogItems } from '@/db/schema'
import { getCatalogViews } from '@/lib/catalog'
import {
  getItemLike,
  getMyLikes,
  setItemLike,
} from '@/lib/catalog/likes/likes.server'
import type { TestPlatform } from '../../../db/platform'
import { createTestPlatform, migrate } from '../../../db/platform'

let proxy: TestPlatform | undefined
let db: Db

beforeAll(async () => {
  proxy = await createTestPlatform()
  const { DB } = proxy.env
  await migrate(DB)
  db = createDb(DB)
  const base = {
    gender: 'any',
    image: '/original.jpg',
    name: '参考',
    promptEn: 'reference',
    promptZh: '参考',
    thumb: '/thumb.jpg',
  } as const
  await db.insert(catalogItems).values([
    { ...base, category: 'hair', id: 1 },
    { ...base, category: 'body', id: 2 },
    { ...base, category: 'pose', id: 3 },
    { ...base, category: 'hair', id: 4 },
  ])
})

const storedCounts = async () =>
  (
    await db
      .select({ id: catalogItems.id, likeCount: catalogItems.likeCount })
      .from(catalogItems)
      .orderBy(catalogItems.id)
  ).map(({ id, likeCount }) => [id, likeCount])

afterAll(async () => {
  await proxy?.dispose()
})

test('并发喜欢、重复提交和反复取消均按当前账号去重，列表与详情人数一致', async () => {
  await Promise.all([
    setItemLike(db, 'one', 1, true),
    setItemLike(db, 'one', 1, true),
    setItemLike(db, 'two', 1, true),
  ])
  expect(await getItemLike(db, 'one', 1)).toEqual({ liked: true, likeCount: 2 })
  expect(await getItemLike(db, 'guest-account', 1)).toEqual({
    liked: false,
    likeCount: 2,
  })
  expect(await getMyLikes(db, 'guest-account')).toEqual([])
  await setItemLike(db, 'one', 1, false)
  expect(await setItemLike(db, 'one', 1, false)).toEqual({
    liked: false,
    likeCount: 1,
  })
  expect(await storedCounts()).toEqual([
    [1, 1],
    [2, 0],
    [3, 0],
    [4, 0],
  ])
  const items = await getCatalogViews(db)
  expect(items.map(({ id, likeCount }) => [id, likeCount])).toEqual([
    [1, 1],
    [4, 0],
    [2, 0],
    [3, 0],
  ])
  expect(await getItemLike(db, 'two', 1)).toEqual({ liked: true, likeCount: 1 })
})

test('下架后只返回无内容的占位，允许本人移除；上架恢复、硬删除级联清理', async () => {
  const setDeprecated = (deprecated: boolean) =>
    db.update(catalogItems).set({ deprecated }).where(eq(catalogItems.id, 2))
  await setItemLike(db, 'reader', 2, true)
  await setItemLike(db, 'other', 2, true)
  await setItemLike(db, 'reader', 3, true)
  await setItemLike(db, 'reader', 2, true)
  expect((await getMyLikes(db, 'reader')).map(({ id }) => id)).toEqual([3, 2])
  await setDeprecated(true)
  expect((await getCatalogViews(db)).map(({ id }) => id)).toEqual([1, 4, 3])
  expect((await getMyLikes(db, 'reader'))[1]).toEqual({ id: 2, item: null })
  await expect(setItemLike(db, 'new', 2, true)).rejects.toThrow('下架')
  await setItemLike(db, 'other', 2, false)
  await setDeprecated(false)
  expect((await getCatalogViews(db)).map(({ id }) => id)).toEqual([1, 4, 2, 3])
  expect(await getMyLikes(db, 'other')).toEqual([])
  expect((await getMyLikes(db, 'reader'))[1].item).toMatchObject({
    category: 'body',
    thumbSrc: '/thumb.jpg',
  })
  await db.delete(catalogItems).where(eq(catalogItems.id, 2))
  expect((await getMyLikes(db, 'reader')).map(({ id }) => id)).toEqual([3])
  expect(await storedCounts()).toEqual([
    [1, 1],
    [3, 1],
    [4, 0],
  ])
  await expect(setItemLike(db, 'reader', 2, true)).rejects.toThrow('不存在')
})
