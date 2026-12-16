import { and, eq, sql } from 'drizzle-orm'
import type { Db } from '@/db'
import type { CatalogRow } from '@/db/schema'
import { recommendationSnapshots as snapshots } from '@/db/schema'
import { CATALOG_CACHE_TTL } from './catalog-cache.server'
import type { RecommendationCard } from './similarity'
import { rankSimilarItems } from './similarity'
import type { BrowseCategory, Category } from './view'
import { isBrowseCategory } from './view'

interface Snapshot {
  cards: Record<number, RecommendationCard>
  related: Record<number, number[]>
}

const cache = new Map<
  BrowseCategory,
  { expires: number; data: Promise<Snapshot> }
>()

async function loadSnapshot(
  db: Db,
  category: BrowseCategory
): Promise<Snapshot> {
  const id = category === 'hair' ? 1 : 2
  const [row] = await db.select().from(snapshots).where(eq(snapshots.id, id))
  if (!row) {
    throw new Error('分类推荐快照缺失')
  }
  const cards: Snapshot['cards'] = JSON.parse(row.cards)
  if (row.related !== null) {
    return { cards, related: JSON.parse(row.related) }
  }

  // 后台变更主动预计算。迁移或直接批量导入后，首次读取仅从本行卡片补算一次。
  const related = rankSimilarItems(category, Object.values(cards))
  const [saved] = await db
    .update(snapshots)
    .set({ related: JSON.stringify(related) })
    .where(
      and(
        eq(snapshots.id, id),
        eq(snapshots.revision, row.revision),
        sql`${snapshots.related} IS NULL`
      )
    )
    .returning({ id: snapshots.id })
  if (!saved) {
    // 其他实例已先写入排名或修改过卡片。仅在竞争时重读一次，避免缓存过期结果。
    const [latest] = await db
      .select()
      .from(snapshots)
      .where(eq(snapshots.id, id))
    if (!latest?.related) {
      throw new Error('推荐快照正在更新')
    }
    return {
      cards: JSON.parse(latest.cards),
      related: JSON.parse(latest.related),
    }
  }
  return { cards, related }
}

function getSnapshot(db: Db, category: BrowseCategory, now: number) {
  const cached = cache.get(category)
  if (cached && cached.expires > now) {
    return cached.data
  }
  const entry = {
    expires: now + CATALOG_CACHE_TTL,
    data: loadSnapshot(db, category),
  }
  cache.set(category, entry)
  entry.data.catch(() => {
    if (cache.get(category) === entry) {
      cache.delete(category)
    }
  })
  return entry.data
}

export async function refreshRecommendations(
  db: Db,
  category: Category,
  recompute = true
) {
  if (!isBrowseCategory(category)) {
    return
  }
  cache.delete(category)
  if (recompute) {
    try {
      await getSnapshot(db, category, Date.now())
    } catch (error) {
      console.warn('推荐快照预计算失败', category, error)
    }
  }
}

export async function getSimilarItems(
  db: Db,
  item: Pick<CatalogRow, 'category' | 'id' | 'deprecated'>,
  now = Date.now()
): Promise<RecommendationCard[]> {
  if (item.deprecated || !isBrowseCategory(item.category)) {
    return []
  }
  try {
    const { cards, related } = await getSnapshot(db, item.category, now)
    return (related[item.id] ?? [])
      .filter((id) => id !== item.id && cards[id])
      .slice(0, 4)
      .map((id) => cards[id])
  } catch (error) {
    console.warn('推荐快照读取失败', item.category, error)
    return []
  }
}
