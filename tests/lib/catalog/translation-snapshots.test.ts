import { expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { createDb } from '@/db'
import {
  catalogItems,
  catalogTags,
  itemTranslations,
  tagTranslations,
  translationSnapshots,
} from '@/db/schema'
import { getCatalogViews } from '@/lib/catalog'
import { readItemTranslationSnapshots } from '@/lib/catalog/translation-snapshots.server'
import { readItemTranslations } from '@/lib/catalog/translations.server'
import { createTestPlatform, migrate, migrationFiles } from '../../db/platform'

const item = {
  category: 'hair',
  gender: 'any',
  id: 1,
  image: '/image',
  name: '发型',
  promptEn: 'hair',
  promptZh: '发型',
  tags: ['短发', '__proto__'],
  thumb: '/thumb',
} as const

test('升级时聚合已有翻译，命中快照时只读在架素材和两行词典', async () => {
  const proxy = await createTestPlatform()
  try {
    const { DB } = proxy.env
    const index = migrationFiles.indexOf('0010_translation_snapshots.sql')
    expect(index).toBeGreaterThan(0)
    await migrate(DB, migrationFiles.slice(0, index))
    const db = createDb(DB)
    // 当前 schema 含后续迁移新增的列，升级前的素材行按旧表结构写入。
    const insertLegacyItem = (
      id: number,
      tags: string[],
      deprecated: boolean
    ) =>
      DB.prepare(
        'INSERT INTO catalog_items (id, category, gender, image, name, prompt_en, prompt_zh, tags, thumb, deprecated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          item.category,
          item.gender,
          item.image,
          item.name,
          item.promptEn,
          item.promptZh,
          JSON.stringify(tags),
          item.thumb,
          Number(deprecated)
        )
        .run()
    await insertLegacyItem(1, [...item.tags], false)
    await insertLegacyItem(2, [], true)
    await db.insert(itemTranslations).values([
      { itemId: 1, locale: 'en', name: 'Hair' },
      { itemId: 1, locale: 'ja', name: '髪型' },
    ])
    await db.insert(tagTranslations).values({
      tagId: 1,
      locale: 'en',
      label: 'Short "hair"',
    })
    await migrate(DB, migrationFiles.slice(index))
    const metrics: D1Meta[] = []
    const measured = createDb({
      prepare: (query: string) => DB.prepare(query),
      async batch(statements: D1PreparedStatement[]) {
        const results = await DB.batch(statements)
        metrics.push(...results.map((result) => result.meta))
        return results
      },
    } as D1Database)
    const views = await getCatalogViews(measured)
    expect(views.map(({ id }) => id)).toEqual([1])
    const [view] = views
    expect(view.names).toEqual({ en: 'Hair', ja: '髪型' })
    expect(view.tagEntries).toEqual([
      { id: 1, zh: '短发', en: 'Short "hair"' },
      { id: 2, zh: '__proto__' },
    ])
    expect(metrics.map((meta) => meta.rows_read)).toEqual([1, 2])
    expect(metrics.map((meta) => meta.rows_written)).toEqual([0, 0])
  } finally {
    await proxy.dispose()
  }
})

test('详情翻译与后台一致，命中时仅读两行，编辑后可独立重建快照', async () => {
  const proxy = await createTestPlatform()
  try {
    const { DB } = proxy.env
    await migrate(DB)
    const db = createDb(DB)
    await db.insert(catalogItems).values({
      ...item,
      tags: [...item.tags, '短发', '', '侧分'],
    })
    await db.insert(itemTranslations).values([
      { itemId: 1, locale: 'en', name: 'Hair' },
      { itemId: 1, locale: 'ja', name: '髪型' },
    ])
    await db.insert(tagTranslations).values([
      { tagId: 1, locale: 'en', label: 'Short hair' },
      { tagId: 1, locale: 'ja', label: 'ショート' },
    ])
    const [row] = await db.select().from(catalogItems)
    const expected = await readItemTranslations(db, row.id)
    expect(await readItemTranslationSnapshots(db, row)).toEqual(expected)

    // 单条查询不返回 D1 元数据，记录并重放实际生成的 SQL。
    const queries: string[] = []
    const measured = createDb({
      prepare(query: string) {
        queries.push(query)
        return DB.prepare(query)
      },
    } as D1Database)
    expect(await readItemTranslationSnapshots(measured, row)).toEqual(expected)
    expect(queries).toHaveLength(1)
    const { meta } = await DB.prepare(queries[0]).all()
    expect(meta.rows_read).toBe(2)
    expect(meta.rows_written).toBe(0)

    await db.delete(itemTranslations)
    expect((await readItemTranslationSnapshots(db, row)).names).toEqual({})
    await db.delete(tagTranslations)
    expect(await readItemTranslationSnapshots(db, row)).toEqual(
      await readItemTranslations(db, row.id)
    )
  } finally {
    await proxy.dispose()
  }
})

test('译名增删改和素材级联删除仅清除名称快照，并发读取可安全重建', async () => {
  const proxy = await createTestPlatform()
  try {
    await migrate(proxy.env.DB)
    const db = createDb(proxy.env.DB)
    const remaining = () =>
      db.select({ id: translationSnapshots.id }).from(translationSnapshots)
    await db.insert(catalogItems).values({ ...item, tags: [] })
    expect((await getCatalogViews(db))[0].names).toEqual({})
    await db
      .insert(itemTranslations)
      .values({ itemId: 1, locale: 'en', name: 'Hair' })
    expect(await remaining()).toEqual([{ id: 2 }])
    const lists = await Promise.all([getCatalogViews(db), getCatalogViews(db)])
    for (const [view] of lists) {
      expect(view.names).toEqual({ en: 'Hair' })
    }
    await db.update(itemTranslations).set({ name: 'Updated' })
    expect(await remaining()).toEqual([{ id: 2 }])
    expect((await getCatalogViews(db))[0].names).toEqual({ en: 'Updated' })
    await db.delete(itemTranslations)
    expect(await remaining()).toEqual([{ id: 2 }])
    expect((await getCatalogViews(db))[0].names).toEqual({})
    await db
      .insert(itemTranslations)
      .values({ itemId: 1, locale: 'ja', name: '髪型' })
    await getCatalogViews(db)
    await db.delete(catalogItems)
    expect(await remaining()).toEqual([{ id: 2 }])
    expect(await getCatalogViews(db)).toEqual([])
  } finally {
    await proxy.dispose()
  }
})

test('标签和译文增删改仅清除标签快照，未翻译时保留中文', async () => {
  const proxy = await createTestPlatform()
  try {
    await migrate(proxy.env.DB)
    const db = createDb(proxy.env.DB)
    const rebuildTags = async () => {
      const remaining = await db
        .select({ id: translationSnapshots.id })
        .from(translationSnapshots)
      expect(remaining).toEqual([{ id: 1 }])
      return (await getCatalogViews(db))[0].tagEntries
    }
    await db.insert(catalogItems).values({ ...item, tags: ['短发'] })
    const tag = { id: 1, zh: '短发' }
    expect(await rebuildTags()).toEqual([tag])
    await db
      .insert(tagTranslations)
      .values({ tagId: 1, locale: 'ja', label: 'ショート' })
    expect(await rebuildTags()).toEqual([{ ...tag, ja: 'ショート' }])
    await db.update(tagTranslations).set({ label: 'ショートヘア' })
    expect(await rebuildTags()).toEqual([{ ...tag, ja: 'ショートヘア' }])
    await db.delete(tagTranslations)
    expect(await rebuildTags()).toEqual([tag])
    await db.insert(catalogTags).values({ id: 2, zh: '长发' })
    await rebuildTags()
    await db
      .update(catalogTags)
      .set({ zh: '长卷发' })
      .where(eq(catalogTags.id, 2))
    await rebuildTags()
    await db.delete(catalogTags).where(eq(catalogTags.id, 2))
    expect(await rebuildTags()).toEqual([tag])
  } finally {
    await proxy.dispose()
  }
})
