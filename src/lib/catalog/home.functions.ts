import { createServerFn } from '@tanstack/react-start'
import { getDb } from '../../db/client'
import { getHomePortraits } from './cases.server'
import { homeSection } from './home'
import { getBrowseViews } from './likes.server'

export const loadHome = createServerFn().handler(async () => {
  const db = await getDb()
  const items = await getBrowseViews(db)
  return {
    gallery: await getHomePortraits(db, items),
    hair: homeSection('hair', items),
    pose: homeSection('pose', items),
  }
})
