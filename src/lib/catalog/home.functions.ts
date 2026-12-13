import { createServerFn } from '@tanstack/react-start'
import { getBrowseViews } from '@/lib/catalog/likes/likes.server'
import { getDb } from '../../db/client'
import { getHomePortraits } from './cases.server'
import { buildHomeData } from './home'

export const loadHome = createServerFn().handler(async () => {
  const db = await getDb()
  const items = await getBrowseViews(db)
  return buildHomeData(items, await getHomePortraits(db, items))
})
