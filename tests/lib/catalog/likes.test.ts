import { afterAll, beforeAll, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { eq } from 'drizzle-orm'
import type { PlatformProxy } from 'wrangler'
import { getPlatformProxy } from 'wrangler'
import type { Db } from '@/db'
import { createDb } from '@/db'
import { catalogItems } from '@/db/schema'
import {
  getItemLike,
  getLikeCount,
  getLikeCounts,
  getMyLikes,
  setItemLike,
} from '@/lib/catalog/likes.server'

let proxy: PlatformProxy<{ DB: D1Database }> | undefined
let db: Db

beforeAll(async () => {
  proxy = await getPlatformProxy({
    configPath: fileURLToPath(
      new URL('../admin/case-test.wrangler.json', import.meta.url)
    ),
    persist: false,
    remoteBindings: false,
    envFiles: [],
  })
  const { DB } = proxy.env
  const migrations = new URL('../../../drizzle/', import.meta.url)
  const statements = readdirSync(migrations)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .flatMap((file) =>
      readFileSync(new URL(file, migrations), 'utf8').split(
        '--> statement-breakpoint'
      )
    )
  await DB.batch(statements.map((statement) => DB.prepare(statement.trim())))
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
  ])
})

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
  expect(await getLikeCount(db, 1)).toBe(1)
  expect((await getLikeCounts(db)).get(1)).toBe(1)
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
  expect((await getMyLikes(db, 'reader'))[1]).toEqual({ id: 2, item: null })
  await expect(setItemLike(db, 'new', 2, true)).rejects.toThrow('下架')
  await setItemLike(db, 'other', 2, false)
  await setDeprecated(false)
  expect(await getMyLikes(db, 'other')).toEqual([])
  expect((await getMyLikes(db, 'reader'))[1].item).toMatchObject({
    category: 'body',
    thumbSrc: '/thumb.jpg',
  })
  await db.delete(catalogItems).where(eq(catalogItems.id, 2))
  expect((await getMyLikes(db, 'reader')).map(({ id }) => id)).toEqual([3])
  expect(await getLikeCount(db, 2)).toBe(0)
  await expect(setItemLike(db, 'reader', 2, true)).rejects.toThrow('不存在')
})
