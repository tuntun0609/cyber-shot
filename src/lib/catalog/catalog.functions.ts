import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDb } from '../../db/client'
import { getAllViews, getItem, toView } from '.'
import { getItemCases } from './cases.server'
import { getLikeCount, getLikeCounts } from './likes.server'
import { readItemTranslations } from './translations.server'
import { isBrowseCategory, isCategory } from './view'

export const loadCatalog = createServerFn().handler(() => getAllViews())

export const loadBrowseCatalog = createServerFn().handler(async () => {
  const [items, counts] = await Promise.all([
    getAllViews(),
    getDb().then(getLikeCounts),
  ])
  return items.map((item) => ({ ...item, likeCount: counts.get(item.id) ?? 0 }))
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
    const [cases, likeCount, dictionary] = await Promise.all([
      isBrowseCategory(item.category) ? getItemCases(db, item.id) : [],
      getLikeCount(db, item.id),
      readItemTranslations(db, item.id),
    ])
    return { ...toView(item), ...dictionary(item.id), cases, likeCount }
  })
