import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDb } from '../../db/client'
import { getCatalogViews, getItem, imageUrl, toView } from '.'
import { getItemCases } from './cases.server'
import {
  getCachedCatalogViews,
  readCachedTranslator,
} from './catalog-cache.server'
import { getSimilarItems } from './recommendation-snapshots.server'
import { isBrowseCategory, isCategory } from './view'

export const loadCatalog = createServerFn().handler(() =>
  getCachedCatalogViews(async () => getCatalogViews(await getDb()))
)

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
      ? await getItem(category, Number(id), 'detail')
      : undefined
    if (!item) {
      throw notFound()
    }
    const db = await getDb()
    const [cases, translate, similar] = await Promise.all([
      isBrowseCategory(item.category) ? getItemCases(db, item.id) : [],
      readCachedTranslator(db, item),
      getSimilarItems(db, item),
    ])
    return {
      ...toView(item),
      ...translate(item),
      similar: similar.map((card) => ({
        ...translate(card),
        category: item.category,
        id: card.id,
        name: card.name,
        tags: card.tags,
        thumbSrc: imageUrl(card.thumb),
        thumbAspectRatio: card.thumbAspectRatio ?? undefined,
      })),
      cases,
      likeCount: item.likeCount,
    }
  })
