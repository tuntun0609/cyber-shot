import { expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { createDb } from '@/db'
import {
  catalogItems,
  catalogTags,
  itemTranslations,
  tagTranslations,
} from '@/db/schema'
import { getCatalogViews } from '@/lib/catalog'
import {
  readItemTranslations,
  readTags,
} from '@/lib/catalog/translations.server'
import { createTestPlatform, migrate } from '../../db/platform'

test('列表按素材标签顺序复用词典，编辑前后均与单条详情一致', async () => {
  const proxy = await createTestPlatform()
  try {
    await migrate(proxy.env.DB)
    const db = createDb(proxy.env.DB)
    const item = {
      gender: 'any',
      image: '/original.jpg',
      name: '参考',
      promptEn: 'reference',
      promptZh: '参考',
      thumb: '/thumb.jpg',
    } as const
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
