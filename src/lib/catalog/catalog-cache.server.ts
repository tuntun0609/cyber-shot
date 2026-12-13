import type { BrowseItemView } from './view'

export const CATALOG_CACHE_TTL = 60_000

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
