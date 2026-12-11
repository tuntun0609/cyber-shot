import { createServerFn } from '@tanstack/react-start'
import { getBrowseViews } from '@/lib/catalog/likes/likes.server'
import { getDb } from '../../db/client'
import { getHomePortraits } from './cases.server'
import { homeSection } from './home'

export const loadHome = createServerFn().handler(async () => {
  const db = await getDb()
  const items = await getBrowseViews(db)
  return {
    gallery: await getHomePortraits(db, items),
    hair: homeSection('hair', items),
    pose: homeSection('pose', items),
  }
})
