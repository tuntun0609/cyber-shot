import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '@/db'
import { getDb } from '../../db/client'
import type { CatalogRow } from '../../db/schema'
import {
  catalogItems,
  catalogTags,
  itemTranslations,
  tagTranslations,
} from '../../db/schema'
import { getEnv } from '../env'
import type { Translations } from './translations'
import { translateTags } from './translations.server'
import type { Category, ItemView } from './view'
import { CATEGORIES } from './view'

const TRAILING_SLASH = /\/$/u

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

export async function getAllViews(db: Db): Promise<ItemView[]> {
  // 0007 的触发器从 tags 生成关联。列表已读到有序标签，按中文名复用词典即可。
  const [rows, names, tags, labels] = await db.batch([
    db.select().from(catalogItems).orderBy(asc(catalogItems.id)),
    db.select().from(itemTranslations),
    db.select().from(catalogTags),
    db.select().from(tagTranslations),
  ])
  const byName = new Map(
    translateTags(tags, labels).map((tag) => [tag.zh, tag])
  )
  const byItem = new Map<number, Translations>()
  for (const { itemId, locale, name } of names) {
    byItem.set(itemId, { ...byItem.get(itemId), [locale]: name })
  }
  // 稳定排序保留同一类别内的 id 升序。
  return rows
    .sort(
      (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category)
    )
    .map((row) => ({
      ...toView(row),
      names: byItem.get(row.id) ?? {},
      tagEntries: [...new Set(row.tags)].flatMap((zh) => byName.get(zh) ?? []),
    }))
}
