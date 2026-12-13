import { and, count, desc, eq, sql } from 'drizzle-orm'
import type { Db } from '@/db'
import {
  catalogItems as items,
  itemTranslations,
  catalogItemLikes as likes,
} from '@/db/schema'
import { getCatalogViews, imageUrl } from '@/lib/catalog'
import type { Translations } from '@/lib/catalog/translations'
import type { ItemView } from '@/lib/catalog/view'

export async function getBrowseViews(
  db: Db,
  catalog: Promise<ItemView[]> = getCatalogViews(db)
) {
  const [views, counts] = await Promise.all([catalog, getLikeCounts(db)])
  return views.map((item) => ({ ...item, likeCount: counts.get(item.id) ?? 0 }))
}

export async function getLikeCounts(db: Db) {
  const rows = await db
    .select({ itemId: likes.itemId, total: count() })
    .from(likes)
    .groupBy(likes.itemId)
  return new Map(rows.map(({ itemId, total }) => [itemId, total]))
}

export function getLikeCount(db: Db, itemId: number) {
  return db.$count(likes, eq(likes.itemId, itemId))
}

function likeState(db: Db, userId: string, itemId: number) {
  return db
    .select({
      liked:
        sql`count(case when ${likes.userId} = ${userId} then 1 end)`.mapWith(
          Boolean
        ),
      likeCount: count(),
    })
    .from(likes)
    .where(eq(likes.itemId, itemId))
}

export async function getItemLike(db: Db, userId: string, itemId: number) {
  const [state] = await likeState(db, userId, itemId)
  return state
}

export async function setItemLike(
  db: Db,
  userId: string,
  itemId: number,
  liked: boolean
) {
  // 在同一条 INSERT 中检查上架状态，重复请求也不会刷新喜欢时间。
  const write = liked
    ? db
        .insert(likes)
        .select(
          sql`select ${items.id}, ${userId}, ${Date.now()} from ${items}
            where ${items.id} = ${itemId} and not ${items.deprecated}`
        )
        .onConflictDoNothing()
    : db
        .delete(likes)
        .where(and(eq(likes.itemId, itemId), eq(likes.userId, userId)))
  const [, [state]] = await db.batch([write, likeState(db, userId, itemId)])
  if (liked && !state.liked) {
    throw new Error('素材不存在或已下架')
  }
  return state
}

export async function getMyLikes(db: Db, userId: string) {
  const rows = await db
    .select({
      category: items.category,
      deprecated: items.deprecated,
      id: items.id,
      name: items.name,
      thumb: items.thumb,
    })
    .from(likes)
    .innerJoin(items, eq(items.id, likes.itemId))
    .where(eq(likes.userId, userId))
    .orderBy(desc(likes.createdAt), desc(likes.itemId))
  const names = new Map<number, Translations>()
  if (rows.length) {
    const labels = await db
      .select({
        id: likes.itemId,
        locale: itemTranslations.locale,
        name: itemTranslations.name,
      })
      .from(likes)
      .innerJoin(itemTranslations, eq(itemTranslations.itemId, likes.itemId))
      .where(eq(likes.userId, userId))
    for (const label of labels) {
      names.set(label.id, {
        ...names.get(label.id),
        [label.locale]: label.name,
      })
    }
  }
  return rows.map(({ category, deprecated, id, name, thumb }) => ({
    id,
    item: deprecated
      ? null
      : {
          category,
          name,
          ...(names.has(id) && { names: names.get(id) }),
          thumbSrc: imageUrl(thumb),
        },
  }))
}
