import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDb } from '../../db/client'
import { getAllViews, getItem, toView } from '.'
import { getItemCases } from './cases.server'
import { isBrowseCategory, isCategory } from './view'

export const loadCatalog = createServerFn().handler(() => getAllViews())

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
    const cases = isBrowseCategory(item.category)
      ? await getItemCases(await getDb(), item.id)
      : []
    return { ...toView(item), cases }
  })
