import { createServerFn } from '@tanstack/react-start'
import { getAllViews } from '.'
import type { CatalogTag } from './translations'
import type { ItemView } from './view'

type HomeCategory = 'hair' | 'pose'

// 落地页精选：写死 id，保证构图稳定；id 不存在或已下架时由同类别其他条目补位
const FEATURED_IDS: Record<HomeCategory, readonly number[]> = {
  hair: [1, 2, 17, 25],
  pose: [39, 46, 47, 53],
}
const FEATURED_SIZE = 4
const TAG_LIMIT = 4

export interface HomeSection {
  count: number
  items: ItemView[]
  tags: CatalogTag[]
}

function pickFeatured(category: HomeCategory, live: ItemView[]) {
  const picked = FEATURED_IDS[category]
    .map((id) => live.find((item) => item.id === id))
    .filter((item): item is ItemView => item !== undefined)
  const rest = live.filter((item) => !picked.includes(item))
  return [...picked, ...rest].slice(0, FEATURED_SIZE)
}

function topTags(live: ItemView[]) {
  const counts = new Map<number, { tag: CatalogTag; count: number }>()
  for (const item of live) {
    for (const tag of item.tagEntries ?? []) {
      counts.set(tag.id, { tag, count: (counts.get(tag.id)?.count ?? 0) + 1 })
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, TAG_LIMIT)
    .map(({ tag }) => tag)
}

function buildSection(category: HomeCategory, items: ItemView[]): HomeSection {
  const live = items.filter(
    (item) => item.category === category && !item.deprecated
  )
  return {
    count: live.length,
    items: pickFeatured(category, live),
    tags: topTags(live),
  }
}

export const loadHome = createServerFn().handler(async () => {
  const items = await getAllViews()
  return {
    hair: buildSection('hair', items),
    pose: buildSection('pose', items),
  }
})
