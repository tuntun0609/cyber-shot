import { asc, eq, sql } from 'drizzle-orm'
import type { Db } from '@/db'
import type { CatalogRow } from '@/db/schema'
import { catalogItems, translationSnapshots } from '@/db/schema'
import type { CatalogTag, Translations } from './translations'

// 公开列表、后台列表和预览只读取卡片和快捷操作所需的列。
export const catalogListColumns = {
  category: catalogItems.category,
  deprecated: catalogItems.deprecated,
  gender: catalogItems.gender,
  id: catalogItems.id,
  image: catalogItems.image,
  imageAspectRatio: catalogItems.imageAspectRatio,
  likeCount: catalogItems.likeCount,
  name: catalogItems.name,
  promptEn: catalogItems.promptEn,
  promptJa: catalogItems.promptJa,
  promptZh: catalogItems.promptZh,
  skeleton: catalogItems.skeleton,
  tags: catalogItems.tags,
  thumb: catalogItems.thumb,
  thumbAspectRatio: catalogItems.thumbAspectRatio,
}

const ITEM_NAMES = 1
const TAGS = 2

function selectSnapshots(db: Db) {
  return db
    .select({
      id: translationSnapshots.id,
      payload: translationSnapshots.payload,
    })
    .from(translationSnapshots)
}

// 视图在写入时检查缺失项。并发请求已补齐时，跳过聚合和写入。
function rebuildMissingSnapshots(db: Db) {
  return db
    .insert(translationSnapshots)
    .select(
      sql`SELECT id, payload, updated_at FROM catalog_missing_translation_snapshots`
    )
}

export async function readCatalogWithTranslations(
  db: Db,
  scope: 'live' | 'all'
) {
  const items = db
    .select({ ...catalogListColumns, createdAt: catalogItems.createdAt })
    .from(catalogItems)
    .where(scope === 'live' ? eq(catalogItems.deprecated, false) : undefined)
    .orderBy(asc(catalogItems.id))
  const snapshots = selectSnapshots(db)

  let [rows, dictionaries] = await db.batch([items, snapshots])
  if (dictionaries.length < 2) {
    // 同一批次重读素材，避免将变更前的标签和变更后的词典混用。
    const [, freshRows, freshDictionaries] = await db.batch([
      rebuildMissingSnapshots(db),
      items,
      snapshots,
    ])
    rows = freshRows
    dictionaries = freshDictionaries
  }
  return { rows, translate: createTranslator(dictionaries) }
}

export async function readItemTranslationSnapshots(db: Db, item: CatalogRow) {
  return (await readSnapshotTranslator(db))(item)
}

export async function readSnapshotTranslator(db: Db) {
  const snapshots = selectSnapshots(db)
  let dictionaries = await snapshots
  if (dictionaries.length < 2) {
    const [, fresh] = await db.batch([rebuildMissingSnapshots(db), snapshots])
    dictionaries = fresh
  }
  return createTranslator(dictionaries)
}

function createTranslator(
  dictionaries: Awaited<ReturnType<typeof selectSnapshots>>
) {
  const names = dictionaries.find((row) => row.id === ITEM_NAMES)
  const tags = dictionaries.find((row) => row.id === TAGS)
  if (!(names && tags)) {
    throw new Error('素材翻译快照不完整')
  }
  const byItem: Record<number, Translations> = JSON.parse(names.payload)
  const byName: Record<string, CatalogTag> = JSON.parse(tags.payload)
  return (row: Pick<CatalogRow, 'id' | 'tags'>) => ({
    names: byItem[row.id] ?? {},
    tagEntries: [...new Set(row.tags)].flatMap((zh) =>
      Object.hasOwn(byName, zh) ? [byName[zh]] : []
    ),
  })
}
