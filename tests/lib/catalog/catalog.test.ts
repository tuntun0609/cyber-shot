import { expect, spyOn, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { createDb } from '@/db'
import * as storage from '@/db/client'
import {
  catalogItems,
  catalogTags,
  itemTranslations,
  tagTranslations,
} from '@/db/schema'
import {
  getCatalogViews,
  getItem,
  getLibraryCounts,
  toView,
} from '@/lib/catalog'
import { catalogItemHead } from '@/lib/catalog/item-head'
import {
  readItemTranslations,
  readTags,
} from '@/lib/catalog/translations.server'
import { hairDescription } from '@/lib/catalog/view'
import {
  createTestPlatform,
  migrate,
  migrationFiles,
  seedLegacyItems,
} from '../../db/platform'

const item = {
  gender: 'any',
  image: '/original.jpg',
  name: '参考',
  promptEn: 'reference',
  promptZh: '参考',
  thumb: '/thumb.jpg',
} as const

test('首页分别统计已上架的发型和姿势，空库返回零', async () => {
  const proxy = await createTestPlatform()
  try {
    await migrate(proxy.env.DB)
    const db = createDb(proxy.env.DB)
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 0 })

    await db.insert(catalogItems).values([
      { ...item, category: 'hair' },
      { ...item, category: 'hair' },
      { ...item, category: 'body' },
      { ...item, category: 'pose' },
      { ...item, category: 'pose', deprecated: true },
    ])
    expect(await getLibraryCounts(db)).toEqual({ hair: 2, pose: 1 })
    await db
      .update(catalogItems)
      .set({ deprecated: true })
      .where(eq(catalogItems.category, 'hair'))
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 1 })
  } finally {
    await proxy.dispose()
  }
})

test('迁移回填在架数量，分类、上架状态和删除操作只影响对应的计数', async () => {
  const proxy = await createTestPlatform()
  try {
    const { DB } = proxy.env
    const index = migrationFiles.indexOf('0013_catalog_library_counts.sql')
    expect(index).toBeGreaterThan(0)
    await migrate(DB, migrationFiles.slice(0, index))
    const db = createDb(DB)
    await seedLegacyItems(DB, [
      { ...item, id: 1, category: 'hair' },
      { ...item, id: 2, category: 'pose' },
      { ...item, id: 3, category: 'pose', deprecated: true },
      { ...item, id: 4, category: 'body' },
    ])
    await migrate(DB, migrationFiles.slice(index))
    expect(await getLibraryCounts(db)).toEqual({ hair: 1, pose: 1 })

    const update = (
      id: number,
      category: 'hair' | 'pose' | 'body',
      deprecated = false
    ) =>
      db
        .update(catalogItems)
        .set({ category, deprecated })
        .where(eq(catalogItems.id, id))
    await update(1, 'pose')
    await update(1, 'pose')
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 2 })
    await update(3, 'hair')
    await update(4, 'pose')
    expect(await getLibraryCounts(db)).toEqual({ hair: 1, pose: 3 })
    await update(2, 'hair', true)
    await update(4, 'body')
    expect(await getLibraryCounts(db)).toEqual({ hair: 1, pose: 1 })
    await db.delete(catalogItems)
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 0 })
  } finally {
    await proxy.dispose()
  }
})

test('升级时修正旧计数，覆盖迁移前的最大 ID 后首页仍只读取一行', async () => {
  const proxy = await createTestPlatform()
  try {
    const { DB } = proxy.env
    const index = migrationFiles.indexOf('0014_repair_library_counts.sql')
    expect(index).toBeGreaterThan(0)
    await migrate(DB, migrationFiles.slice(0, index))
    const db = createDb(DB)
    await seedLegacyItems(DB, [
      { ...item, id: 1, category: 'hair' },
      { ...item, id: 9, category: 'pose' },
    ])
    await DB.prepare(
      'UPDATE catalog_library_counts SET hair = 0, pose = 5'
    ).run()
    await migrate(DB, migrationFiles.slice(index))
    expect(await getLibraryCounts(db)).toEqual({ hair: 1, pose: 1 })

    await DB.prepare(`
      INSERT OR REPLACE INTO catalog_items
        (id, category, name, prompt_en, prompt_zh, gender, image, thumb)
      SELECT 9, category, name, prompt_en, prompt_zh, gender, image, thumb
      FROM catalog_items WHERE id = 1
    `).run()
    const result = await DB.prepare(
      'SELECT hair, pose FROM catalog_library_counts WHERE id = 1'
    ).all()
    expect(result.results).toEqual([{ hair: 2, pose: 0 }])
    expect(result.meta.rows_read).toBe(1)
  } finally {
    await proxy.dispose()
  }
})

test('覆盖同一 ID、跨分类替换及忽略冲突后，首页数量与在架素材一致', async () => {
  const proxy = await createTestPlatform()
  try {
    const { DB } = proxy.env
    await migrate(DB)
    const db = createDb(DB)
    await db.insert(catalogItems).values([
      { ...item, id: 1, category: 'hair' },
      { ...item, id: 2, category: 'pose' },
    ])
    const replace = DB.prepare(`
      INSERT OR REPLACE INTO catalog_items
        (id, category, deprecated, name, prompt_en, prompt_zh, gender, image, thumb)
      VALUES (?, ?, ?, '参考', 'reference', '参考', 'any', '/original.jpg', '/thumb.jpg')
    `)
    await replace.bind(2, 'pose', 0).run()
    expect(await getLibraryCounts(db)).toEqual({ hair: 1, pose: 1 })
    await replace.bind(1, 'pose', 0).run()
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 2 })
    await replace.bind(1, 'body', 0).run()
    await replace.bind(2, 'hair', 1).run()
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 0 })

    await db.batch([
      db
        .insert(catalogItems)
        .values({ ...item, id: 1, category: 'hair' })
        .onConflictDoNothing(),
      db
        .insert(catalogItems)
        .values({ ...item, id: 2, category: 'hair' })
        .onConflictDoUpdate({
          target: catalogItems.id,
          set: { deprecated: false },
        }),
      db.insert(catalogItems).values({ ...item, category: 'pose' }),
    ])
    expect(await getLibraryCounts(db)).toEqual({ hair: 1, pose: 1 })
    await DB.prepare(
      'UPDATE OR REPLACE catalog_items SET id = 2 WHERE id = 3'
    ).run()
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 1 })
    await db.delete(catalogItems)
    expect(await getLibraryCounts(db)).toEqual({ hair: 0, pose: 0 })
  } finally {
    await proxy.dispose()
  }
})

test('列表按素材标签顺序复用词典，编辑前后均与单条详情一致', async () => {
  const proxy = await createTestPlatform()
  try {
    await migrate(proxy.env.DB)
    const db = createDb(proxy.env.DB)
    await db.insert(catalogItems).values([
      { ...item, id: 1, category: 'pose', tags: ['日常'] },
      {
        ...item,
        id: 2,
        category: 'hair',
        tags: ['短发', '日常', '短发', ''],
      },
      { ...item, id: 3, category: 'hair', deprecated: true },
    ])
    const [shared] = await db
      .select()
      .from(catalogTags)
      .where(eq(catalogTags.zh, '日常'))
    await db.insert(tagTranslations).values([
      { tagId: shared.id, locale: 'ja', label: '日常的' },
      { tagId: shared.id, locale: 'en', label: 'Everyday' },
    ])
    await db.insert(itemTranslations).values({
      itemId: 2,
      locale: 'en',
      name: 'Short hair',
    })

    const checkDetails = async () => {
      const views = await getCatalogViews(db, 'all')
      const details = await Promise.all(
        views.map(({ id }) => readItemTranslations(db, id))
      )
      expect(
        views.map(({ names, tagEntries }) => ({ names, tagEntries }))
      ).toEqual(details)
      return views
    }
    const views = await checkDetails()
    const translated = { ...shared, en: 'Everyday', ja: '日常的' }
    expect(views.map(({ id }) => id)).toEqual([2, 3, 1])
    expect(views[0].names).toEqual({ en: 'Short hair' })
    expect(views[0].tagEntries).toEqual([
      { id: expect.any(Number), zh: '短发' },
      translated,
    ])
    expect(views[1]).toMatchObject({
      deprecated: true,
      names: {},
      tagEntries: [],
    })
    expect(views[2].tagEntries).toEqual([translated])
    expect(await readTags(db)).toEqual([translated, views[0].tagEntries?.[0]])

    await db
      .update(catalogItems)
      .set({ tags: ['日常', '齐肩'] })
      .where(eq(catalogItems.id, 2))
    const [edited] = await checkDetails()
    expect(edited.tagEntries?.map((tag) => tag.zh)).toEqual(['日常', '齐肩'])
  } finally {
    await proxy.dispose()
  }
})

test('三语介绍随单条详情读取，列表和预览 SQL 均不含介绍列', async () => {
  const proxy = await createTestPlatform()
  const { DB } = proxy.env
  const queries: string[] = []
  const db = createDb({
    prepare(query: string) {
      queries.push(query)
      return DB.prepare(query)
    },
    batch: (statements: D1PreparedStatement[]) => DB.batch(statements),
  } as D1Database)
  const mockDb = spyOn(storage, 'getDb').mockResolvedValue(db)
  try {
    const index = migrationFiles.indexOf('0016_hair_descriptions.sql')
    expect(index).toBeGreaterThan(0)
    await migrate(DB, migrationFiles.slice(0, index))
    await seedLegacyItems(DB, [{ ...item, category: 'hair', id: 1 }])
    await migrate(DB, migrationFiles.slice(index))
    const legacy = await getItem('hair', 1, 'detail')
    expect(legacy).toMatchObject({
      descriptionZh: null,
      descriptionJa: null,
      descriptionEn: null,
    })
    await db
      .update(catalogItems)
      .set({
        descriptionZh: '  轻盈的短发。  ',
        descriptionJa: '  ',
        descriptionEn: 'A short cut.',
      })
      .where(eq(catalogItems.id, 1))
    queries.length = 0
    const publicList = await getCatalogViews(db)
    const adminList = await getCatalogViews(db, 'all')
    const preview = await getItem('hair', 1)
    for (const view of [publicList[0], adminList[0], preview]) {
      expect(view).not.toHaveProperty('descriptionZh')
      expect(view).not.toHaveProperty('descriptionEn')
      expect(view).not.toHaveProperty('descriptionJa')
    }
    expect(queries.join(' ')).not.toContain('description_')
    queries.length = 0
    const row = await getItem('hair', 1, 'detail')
    if (!row) {
      throw new Error('缺少发型详情')
    }
    const view = toView(row)
    expect(hairDescription(view, 'zh')).toBe('轻盈的短发。')
    expect(hairDescription(view, 'en')).toBe('A short cut.')
    expect(hairDescription(view, 'ja')).toBeUndefined()
    expect(catalogItemHead({ loaderData: view }).meta).toContainEqual({
      name: 'description',
      content: expect.stringContaining('轻盈的短发。'),
    })
    expect(queries).toHaveLength(1)
    expect(queries[0]).toContain('description_zh')
    const { meta } = await DB.prepare(queries[0]).bind(1, 'hair', 1).all()
    expect(meta.rows_read).toBe(1)
  } finally {
    mockDb.mockRestore()
    await proxy.dispose()
  }
})
