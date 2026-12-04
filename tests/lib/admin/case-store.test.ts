import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { eq } from 'drizzle-orm'
import type { PlatformProxy } from 'wrangler'
import { getPlatformProxy } from 'wrangler'
import type { Db } from '@/db'
import { createDb } from '@/db'
import * as storage from '@/db/client'
import { catalogCases, catalogItems } from '@/db/schema'
import {
  addAdminCase,
  deleteCase,
  editCase,
} from '@/lib/admin/case-store.server'
import { getAdminItemCases, getItemCases } from '@/lib/catalog/cases.server'
import * as env from '@/lib/env'

const itemFields = {
  gender: 'any',
  image: 'preview.jpg',
  name: '素材',
  promptEn: 'preview',
  promptZh: '参考图',
  thumb: 'preview.jpg',
} as const

async function seedLegacyCases(DB: D1Database) {
  // 此处数据库尚在 0002，历史记录只能使用当时已存在的列。
  const item = DB.prepare(`INSERT INTO catalog_items
    (id, category, name, prompt_en, prompt_zh, gender, image, thumb)
    VALUES (?, ?, '素材', 'preview', '参考图', 'any', 'preview.jpg', 'preview.jpg')`)
  await DB.batch([
    item.bind(1, 'hair'),
    item.bind(2, 'pose'),
    DB.prepare(
      "INSERT INTO catalog_cases (id, image, prompt) VALUES (12, 'old.jpg', '旧提示词')"
    ),
    DB.prepare(
      'INSERT INTO catalog_case_items (case_id, item_id) VALUES (12, 1), (12, 2)'
    ),
  ])
}

describe('成图案例 · D1', () => {
  let proxy: PlatformProxy<{ DB: D1Database; BUCKET: R2Bucket }> | undefined
  let db: Db
  let bucket: R2Bucket
  const mockEnv = spyOn(env, 'getEnv')

  beforeAll(async () => {
    mockEnv.mockReturnValue({
      CLERK_PUBLISHABLE_KEY: 'test',
      CLERK_SECRET_KEY: 'test',
      IMAGE_BASE_URL: 'https://images.example',
    })
    proxy = await getPlatformProxy({
      configPath: fileURLToPath(
        new URL('./case-test.wrangler.json', import.meta.url)
      ),
      persist: false,
      remoteBindings: false,
      envFiles: [],
    })
    const migrations = new URL('../../../drizzle/', import.meta.url)
    const { DB } = proxy.env
    bucket = proxy.env.BUCKET
    const files = readdirSync(migrations)
      .filter((name) => name.endsWith('.sql'))
      .sort()
    const migrate = (batch: string[]) =>
      DB.batch(
        batch.flatMap((file) =>
          readFileSync(new URL(file, migrations), 'utf8')
            .split('--> statement-breakpoint')
            .map((statement) => DB.prepare(statement.trim()))
        )
      )
    const upgrade = files.indexOf('0003_item_owned_cases.sql')
    await migrate(files.slice(0, upgrade))
    await seedLegacyCases(DB)
    await migrate(files.slice(upgrade))
    db = createDb(DB)
    await db.insert(catalogItems).values([
      { ...itemFields, category: 'hair', id: 66 },
      { ...itemFields, category: 'pose', id: 74 },
      { ...itemFields, category: 'body', id: 88 },
      { ...itemFields, category: 'pose', id: 91 },
    ])
  })

  afterAll(async () => {
    mockEnv.mockRestore()
    await proxy?.dispose()
  })

  test('配置远程图床时，前后台在开发环境仍能读取本地上传的案例', async () => {
    const localKey = 'cyber-shot/本地 1.jpg'
    const remoteKey = 'cyber-shot/remote.jpg'
    await bucket.put(localKey, 'fixture')
    const [{ id: itemId }] = await db
      .insert(catalogItems)
      .values({ ...itemFields, category: 'hair' })
      .returning({ id: catalogItems.id })
    await db.insert(catalogCases).values([
      { image: localKey, itemId, status: 'approved' },
      { image: remoteKey, itemId, status: 'approved' },
    ])
    const localPath = `/cyber-shot/${encodeURIComponent('本地 1.jpg')}`
    const remoteSrc = `https://images.example/${remoteKey}`
    const mode = process.env.NODE_ENV
    const getBucket = spyOn(storage, 'getBucket').mockResolvedValue(bucket)
    try {
      process.env.NODE_ENV = 'development'
      const lists = await Promise.all([
        getAdminItemCases(db, itemId),
        getItemCases(db, itemId),
      ])
      for (const rows of lists) {
        expect(rows.map((row) => row.imageSrc)).toEqual([remoteSrc, localPath])
      }
      process.env.NODE_ENV = 'production'
      getBucket.mockClear()
      expect(
        (await getAdminItemCases(db, itemId)).map((row) => row.imageSrc)
      ).toEqual([remoteSrc, `https://images.example${localPath}`])
      expect(getBucket).not.toHaveBeenCalled()
    } finally {
      getBucket.mockRestore()
      if (mode === undefined) {
        delete process.env.NODE_ENV
      } else {
        process.env.NODE_ENV = mode
      }
    }
  })

  test('迁移为每个旧关联保留图片和提示词，不推测历史作者', async () => {
    const oldItem = await db
      .select()
      .from(catalogItems)
      .where(eq(catalogItems.id, 1))
      .get()
    expect(oldItem).toMatchObject({
      promptEn: 'preview',
      promptJa: null,
      promptZh: '参考图',
    })
    const legacy = {
      authorId: null,
      featuredPriority: 0,
      imageSrc: 'https://images.example/old.jpg',
      isFeatured: false,
      prompt: '旧提示词',
      status: 'approved',
    }
    expect(await getAdminItemCases(db, 1)).toEqual([{ ...legacy, id: 12 }])
    const copies = await getAdminItemCases(db, 2)
    expect(copies).toEqual([{ ...legacy, id: expect.any(Number) }])
    expect(copies[0].id).not.toBe(12)
    expect(await getItemCases(db, 1)).toEqual([
      {
        id: 12,
        imageSrc: legacy.imageSrc,
        isFeatured: false,
        prompt: legacy.prompt,
      },
    ])
    const old = await db
      .select()
      .from(catalogCases)
      .where(eq(catalogCases.id, 12))
      .get()
    expect(old).toMatchObject({ reviewedAt: null, reviewedBy: null })
  })

  test('同图可以分属不同素材，编辑、去重、作者和删除互不影响', async () => {
    const image = 'photos/写真 1.jpg'
    const imageSrc = `https://images.example/photos/${encodeURIComponent('写真 1.jpg')}`
    const hair = await addAdminCase(db, {
      adminUserId: 'user_hair',
      featuredPriority: 10,
      image,
      itemId: 66,
      prompt: null,
    })
    const pose = await addAdminCase(db, {
      adminUserId: 'user_pose',
      image,
      itemId: 74,
      prompt: '姿势提示词',
    })
    expect(hair.id).not.toBe(pose.id)
    await expect(
      addAdminCase(db, {
        adminUserId: 'user_other',
        image,
        itemId: 66,
        prompt: '重复',
      })
    ).rejects.toThrow('已添加')
    await expect(
      editCase(db, {
        featuredPriority: 20,
        id: hair.id,
        itemId: 74,
        prompt: '误改',
      })
    ).rejects.toThrow('不存在')
    await expect(deleteCase(db, { id: pose.id, itemId: 66 })).rejects.toThrow(
      '不存在'
    )
    await editCase(db, { id: hair.id, itemId: 66, prompt: '发型提示词' })
    const hairView = {
      id: hair.id,
      imageSrc,
      isFeatured: true,
      prompt: '发型提示词',
    }
    expect(await getItemCases(db, 66)).toEqual([hairView])
    expect(await getAdminItemCases(db, 66)).toEqual([
      {
        ...hairView,
        authorId: 'user_hair',
        featuredPriority: 10,
        status: 'approved',
      },
    ])
    await deleteCase(db, { id: hair.id, itemId: 66 })
    expect(await getItemCases(db, 66)).toEqual([])
    expect(await getAdminItemCases(db, 74)).toEqual([
      {
        featuredPriority: 0,
        id: pose.id,
        imageSrc,
        isFeatured: false,
        prompt: '姿势提示词',
        authorId: 'user_pose',
        status: 'approved',
      },
    ])
  })

  test('编辑提示词和精选优先级不改变审核记录，也不公开未通过的案例', async () => {
    const itemId = 91
    const approved = await addAdminCase(db, {
      adminUserId: 'user_admin',
      image: 'admin.jpg',
      itemId,
      prompt: null,
    })
    const audit = () =>
      db
        .select({
          reviewedAt: catalogCases.reviewedAt,
          reviewedBy: catalogCases.reviewedBy,
          status: catalogCases.status,
        })
        .from(catalogCases)
        .where(eq(catalogCases.id, approved.id))
        .get()
    const original = await audit()
    expect(original).toEqual({
      reviewedAt: expect.any(Date),
      reviewedBy: 'user_admin',
      status: 'approved',
    })
    const [pending] = await db
      .insert(catalogCases)
      .values({ authorId: 'user_member', image: 'pending.jpg', itemId })
      .returning({ id: catalogCases.id })
    await db.insert(catalogCases).values({
      featuredPriority: 60,
      image: 'rejected.jpg',
      itemId,
      status: 'rejected',
    })
    await editCase(db, {
      featuredPriority: 90,
      id: pending.id,
      itemId,
      prompt: '不代表审核通过',
    })
    await editCase(db, {
      featuredPriority: 10,
      id: approved.id,
      itemId,
      prompt: '补充提示词',
    })
    expect(await audit()).toEqual(original)
    expect(
      (await getAdminItemCases(db, itemId)).map((entry) => entry.status)
    ).toEqual(['pending', 'rejected', 'approved'])
    expect(await getItemCases(db, itemId)).toEqual([
      {
        id: approved.id,
        imageSrc: 'https://images.example/admin.jpg',
        isFeatured: true,
        prompt: '补充提示词',
      },
    ])
  })

  test('前后台按优先级降序、同值按新到旧；归零后回到普通案例中', async () => {
    const [{ id: itemId }] = await db
      .insert(catalogItems)
      .values({ ...itemFields, category: 'pose' })
      .returning({ id: catalogItems.id })
    const base = { itemId, status: 'approved' } as const
    const [top, olderTie, newerTie, ordinary] = await db
      .insert(catalogCases)
      .values([
        { ...base, image: 'top.jpg', featuredPriority: 20 },
        { ...base, image: 'older.jpg', featuredPriority: 10 },
        { ...base, image: 'newer.jpg', featuredPriority: 10 },
        { ...base, image: 'ordinary.jpg' },
      ])
      .returning({ id: catalogCases.id })

    const ids = [top.id, newerTie.id, olderTie.id, ordinary.id]
    expect((await getAdminItemCases(db, itemId)).map((row) => row.id)).toEqual(
      ids
    )
    expect((await getItemCases(db, itemId)).map((row) => row.id)).toEqual(ids)

    await editCase(db, {
      id: top.id,
      itemId,
      featuredPriority: 0,
      prompt: null,
    })
    expect(
      (await getItemCases(db, itemId)).map((row) => [row.id, row.isFeatured])
    ).toEqual([
      [newerTie.id, true],
      [olderTie.id, true],
      [ordinary.id, false],
      [top.id, false],
    ])
  })

  test.each([-1, 0.5, Number.MAX_SAFE_INTEGER + 1])(
    'D1 约束拒绝直接写入无效优先级 %s',
    async (featuredPriority) => {
      await expect(
        db
          .insert(catalogCases)
          .values({
            featuredPriority,
            image: 'invalid-priority.jpg',
            itemId: 1,
          })
          .run()
      ).rejects.toThrow()
    }
  )

  test.each([88, 999])(
    '不允许为身材或不存在的素材 %i 创建案例',
    async (itemId) => {
      await expect(
        addAdminCase(db, {
          adminUserId: 'user_admin',
          image: 'invalid.jpg',
          itemId,
          prompt: null,
        })
      ).rejects.toThrow('发型或姿势')
      expect(await getItemCases(db, itemId)).toEqual([])
    }
  )
})
