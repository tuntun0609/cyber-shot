import type { Db } from '@/db'
import type { CatalogRow } from '@/db/schema'
import { readSnapshotTranslator } from './translation-snapshots.server'
import type { BrowseItemView } from './view'

export const CATALOG_CACHE_TTL = 5 * 60_000

let cached: { expires: number; views: Promise<BrowseItemView[]> } | undefined

// 同一 isolate 内的请求共享素材视图，并发请求复用同一次 D1 查询；失败时不缓存。
export function getCachedCatalogViews(
  load: () => Promise<BrowseItemView[]>,
  now = Date.now()
): Promise<BrowseItemView[]> {
  if (cached && cached.expires > now) {
    return cached.views
  }
  const entry = { expires: now + CATALOG_CACHE_TTL, views: load() }
  cached = entry
  entry.views.catch(() => {
    if (cached === entry) {
      cached = undefined
    }
  })
  return entry.views
}

export function clearCatalogCache() {
  cached = undefined
}

const sameTags = (a: string[], b: string[]) =>
  a.length === b.length && a.every((tag, index) => tag === b[index])

// 列表缓存有效时复用其中的译文，不为单条请求触发全量加载；未命中或标签已变更时读取快照。
export async function readCachedItemTranslations(
  db: Db,
  item: Pick<CatalogRow, 'id' | 'tags'>,
  now = Date.now()
) {
  return (await readCachedTranslator(db, item, now))(item)
}

// 详情和所有推荐卡片共用同一份翻译，禁止逐卡片查询。
export async function readCachedTranslator(
  db: Db,
  item: Pick<CatalogRow, 'id' | 'tags'>,
  now = Date.now()
) {
  const views =
    cached && cached.expires > now
      ? await cached.views.catch(() => undefined)
      : undefined
  const find = (row: Pick<CatalogRow, 'id' | 'tags'>) =>
    views?.find(
      (entry) => entry.id === row.id && sameTags(entry.tags, row.tags)
    )
  const view = find(item)
  if (view?.names && view.tagEntries) {
    return (row: Pick<CatalogRow, 'id' | 'tags'>) => {
      const entry = row.id === item.id ? view : find(row)
      return { names: entry?.names ?? {}, tagEntries: entry?.tagEntries ?? [] }
    }
  }
  return readSnapshotTranslator(db)
}
