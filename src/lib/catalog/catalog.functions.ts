import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getBrowseViews, getLikeCount } from '@/lib/catalog/likes/likes.server'
import type { Db } from '../../db'
import { getDb } from '../../db/client'
import { getCatalogViews, getItem, toView } from '.'
import { getItemCases } from './cases.server'
import { getCachedCatalogViews } from './catalog-cache.server'
import { readItemTranslations } from './translations.server'
import { isBrowseCategory, isCategory } from './view'

const cachedViews = (db: Db) => getCachedCatalogViews(() => getCatalogViews(db))

export const loadCatalog = createServerFn().handler(() =>
  getDb().then(cachedViews)
)

export const loadBrowseCatalog = createServerFn().handler(async () => {
  const db = await getDb()
  return getBrowseViews(db, cachedViews(db))
})

const itemParams = z.object({
  category: z.string(),
  id: z.string().regex(/^[1-9]\d{0,9}$/u),
})

export const loadCatalogItem = createServerFn()
  .validator((params: { category: string; id: string }) => {
    const parsed = itemParams.safeParse(params)
    if (!parsed.success) {
      throw notFound()
    }
    return parsed.data
  })
  .handler(async ({ data }) => {
    const { category, id } = data
    const item = isCategory(category)
      ? await getItem(category, Number(id))
      : undefined
    if (!item) {
      throw notFound()
    }
    const db = await getDb()
    const [cases, likeCount, translations] = await Promise.all([
      isBrowseCategory(item.category) ? getItemCases(db, item.id) : [],
      getLikeCount(db, item.id),
      readItemTranslations(db, item.id),
    ])
    return { ...toView(item), ...translations, cases, likeCount }
  })
