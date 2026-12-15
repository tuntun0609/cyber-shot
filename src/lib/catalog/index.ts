import { and, eq } from 'drizzle-orm'
import type { Db } from '@/db'
import { getDb } from '../../db/client'
import type { CatalogRow } from '../../db/schema'
import { catalogItems, catalogLibraryCounts } from '../../db/schema'
import { getEnv } from '../env'
import { readCatalogWithTranslations } from './translation-snapshots.server'
import type { BrowseItemView, Category, ItemView } from './view'
import { CATEGORIES } from './view'

const TRAILING_SLASH = /\/$/u

export async function getLibraryCounts(db: Db) {
  const [counts] = await db
    .select({
      hair: catalogLibraryCounts.hair,
      pose: catalogLibraryCounts.pose,
    })
    .from(catalogLibraryCounts)
    .where(eq(catalogLibraryCounts.id, 1))
  if (!counts) {
    throw new Error('素材库统计记录缺失')
  }
  return counts
}

// category 与行不一致时视为不存在，详情页据此返回 404
export async function getItem(
  category: Category,
  id: number
): Promise<CatalogRow | undefined> {
  const db = await getDb()
  const [item] = await db
    .select()
    .from(catalogItems)
    .where(and(eq(catalogItems.id, id), eq(catalogItems.category, category)))
    .limit(1)
  return item
}

// 本地路径直接使用；对象 key 配置域名后从远程读取，否则从 public 读取
export function imageUrl(key: string): string {
  if (key.startsWith('/')) {
    return key
  }
  const base = getEnv().IMAGE_BASE_URL
  if (!base) {
    return `/${key}`
  }
  return `${base.replace(TRAILING_SLASH, '')}/${key}`
}

export function toView(item: CatalogRow): ItemView {
  return {
    category: item.category,
    deprecated: item.deprecated,
    gender: item.gender,
    id: item.id,
    imageAspectRatio: item.imageAspectRatio ?? undefined,
    imageSrc: imageUrl(item.image),
    name: item.name,
    promptEn: item.promptEn,
    promptJa: item.promptJa ?? undefined,
    promptZh: item.promptZh,
    skeletonSrc: item.skeleton ? imageUrl(item.skeleton) : undefined,
    tags: item.tags,
    thumbAspectRatio: item.thumbAspectRatio ?? undefined,
    thumbSrc: imageUrl(item.thumb),
  }
}

export async function getCatalogViews(
  db: Db,
  scope: 'live' | 'all' = 'live'
): Promise<BrowseItemView[]> {
  const { rows, translate } = await readCatalogWithTranslations(db, scope)
  // 稳定排序保留同一类别内的 id 升序。
  return rows
    .sort(
      (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category)
    )
    .map((row) => ({
      ...toView(row),
      ...translate(row),
      likeCount: row.likeCount,
    }))
}
