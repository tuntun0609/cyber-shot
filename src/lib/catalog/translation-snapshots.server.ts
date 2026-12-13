import { asc, eq, sql } from 'drizzle-orm'
import type { Db } from '@/db'
import type { CatalogRow } from '@/db/schema'
import { catalogItems, translationSnapshots } from '@/db/schema'
import type { CatalogTag, Translations } from './translations'

const ITEM_NAMES = 1
const TAGS = 2

export async function readCatalogWithTranslations(
  db: Db,
  scope: 'live' | 'all'
) {
  const items = db
    .select()
    .from(catalogItems)
    .where(scope === 'live' ? eq(catalogItems.deprecated, false) : undefined)
    .orderBy(asc(catalogItems.id))
  const snapshots = db
    .select({
      id: translationSnapshots.id,
      payload: translationSnapshots.payload,
    })
    .from(translationSnapshots)

  let [rows, dictionaries] = await db.batch([items, snapshots])
  if (dictionaries.length < 2) {
    // 视图在写入时检查缺失项。并发请求已补齐时，跳过聚合和写入。
    // 同一批次重读素材，避免将变更前的标签和变更后的词典混用。
    const rebuild = db
      .insert(translationSnapshots)
      .select(
        sql`SELECT id, payload, updated_at FROM catalog_missing_translation_snapshots`
      )
    const [, freshRows, freshDictionaries] = await db.batch([
      rebuild,
      items,
      snapshots,
    ])
    rows = freshRows
    dictionaries = freshDictionaries
  }

  const names = dictionaries.find((row) => row.id === ITEM_NAMES)
  const tags = dictionaries.find((row) => row.id === TAGS)
  if (!(names && tags)) {
    throw new Error('素材翻译快照不完整')
  }
  const byItem: Record<number, Translations> = JSON.parse(names.payload)
  const byName: Record<string, CatalogTag> = JSON.parse(tags.payload)
  const translate = (row: CatalogRow) => ({
    names: byItem[row.id] ?? {},
    tagEntries: [...new Set(row.tags)].flatMap((zh) =>
      Object.hasOwn(byName, zh) ? [byName[zh]] : []
    ),
  })
  return { rows, translate }
}
