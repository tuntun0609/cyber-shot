import type { Locale } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'
import { matchesItemQuery } from './browse/search'
import type { BrowseCategory, BrowseItemView, ItemView } from './view'
import { isBrowseCategory } from './view'

export interface HomeSection {
  count: number
  items: BrowseItemView[]
}

export interface HomePortrait {
  imageSrc: string
  item: BrowseItemView
}

export interface HomeData {
  gallery: HomePortrait[]
  hair: HomeSection
  pose: HomeSection
  previews: BrowseItemView[]
}

const FEATURED_IDS = {
  hair: [113, 118, 147, 145],
  pose: [49, 39, 55, 136],
}

export function isHomeItem(item: ItemView) {
  return !item.deprecated && isBrowseCategory(item.category)
}

export function homeSection(
  category: BrowseCategory,
  items: BrowseItemView[]
): HomeSection {
  const live = items.filter(
    (item) => !item.deprecated && item.category === category
  )
  const preferred = FEATURED_IDS[category]
  const byId = new Map(live.map((item) => [item.id, item]))
  // 本地 D1 单独导入了这张图，编号与线上不同。线上编号存在时始终以它为准。
  if (
    process.env.NODE_ENV !== 'production' &&
    category === 'pose' &&
    !items.some((item) => item.id === 136)
  ) {
    const closeUp = live.find((item) => item.name === '俯拍仰面扶头近景')
    if (closeUp) {
      byId.set(136, closeUp)
    }
  }
  const picks = preferred.flatMap((id) => byId.get(id) ?? [])
  const rest = live.filter((item) => !picks.includes(item))
  return {
    count: live.length,
    items: [...picks, ...rest].slice(0, preferred.length),
  }
}

// 从弧形画廊中心向右排列，末尾几张环绕到中心左侧。
export const HOME_CASE_IDS = [10, 13, 11, 15, 4, 7, 14, 8, 12, 9]

export function pickPortraits(
  items: BrowseItemView[],
  cases: { id: number; image: string; itemId: number }[]
) {
  const live = new Map(items.filter(isHomeItem).map((item) => [item.id, item]))
  const byId = new Map(cases.map((row) => [row.id, row]))
  return HOME_CASE_IDS.flatMap((id) => {
    const row = byId.get(id)
    const item = row && live.get(row.itemId)
    if (!(row && item)) {
      return []
    }
    live.delete(item.id)
    return [{ image: row.image, item }]
  })
}

// 标题里从左到右的素材 ID。中间一张在最前面。
const TITLE_PHOTOS = [2, 106, 22]
const suggestions = [
  { label: m.home_page_short, photos: [2, 106, 80] },
  { label: m.home_page_curls, photos: [2, 22, 80] },
  { label: m.home_page_braids, photos: [2, 66, 64] },
  { label: m.home_page_seated, photos: [39, 36, 46], pose: true },
  { label: m.home_page_chin, photos: [36, 46, 39], pose: true },
]

// 姿势用三张缩略图，发型只在中间的成图缺失时需要缩略图。
const previewIds = new Set(
  suggestions.flatMap(({ photos, pose }) => (pose ? photos : [photos[1]]))
)

export function buildHomeData(
  items: BrowseItemView[],
  gallery: HomePortrait[]
): HomeData {
  const hair = homeSection('hair', items)
  const pose = homeSection('pose', items)
  const available = new Set([
    ...hair.items.map((item) => item.id),
    ...pose.items.map((item) => item.id),
    ...gallery.map(({ item }) => item.id),
  ])
  const previews = items.filter(
    (item) =>
      previewIds.has(item.id) && isHomeItem(item) && !available.has(item.id)
  )
  return { gallery, hair, pose, previews }
}

export function homeSuggestions(locale: Locale) {
  return suggestions.map(({ label }) => label({}, { locale }))
}

function findSuggestion(query: string, locale: Locale) {
  const term = query.toLowerCase()
  return suggestions.find(
    ({ label }) => label({}, { locale }).toLowerCase() === term
  )
}

function thumbnail(item: BrowseItemView): HomePortrait {
  return { imageSrc: item.thumbSrc, item }
}

export function homeTitlePhotos(data: HomeData, query: string, locale: Locale) {
  const suggestion = findSuggestion(query, locale)
  const ids = suggestion?.photos ?? TITLE_PHOTOS
  const source = suggestion?.pose
    ? [
        ...data.pose.items,
        ...data.previews.filter((item) => item.category === 'pose'),
      ].map(thumbnail)
    : data.gallery
  const picks = ids.map((id) => source.find(({ item }) => item.id === id))

  // 指定成图缺失时，优先让同一搜索词的素材出现在中间。
  if (suggestion && !picks[1]) {
    const term = suggestion.label({}, { locale: 'zh' })
    const match = source.find(({ item }) => matchesItemQuery(item, term))
    if (match) {
      const index = picks.indexOf(match)
      if (index >= 0) {
        picks[index] = undefined
      }
      picks[1] = match
    } else if (!suggestion.pose) {
      const item = [...data.hair.items, ...data.previews].find(
        (row) => row.id === ids[1]
      )
      if (item) {
        picks[1] = thumbnail(item)
      }
    }
  }
  const rest = source.filter((row) => !picks.includes(row))
  return picks.flatMap((photo) => photo ?? rest.shift() ?? [])
}

// 译名或日文提示词尚未补齐时，快捷搜索仍能匹配原始中文素材。
export function homeSearchTerms(query: string, locale: Locale) {
  const terms = [query]
  if (locale !== 'zh') {
    const suggestion = findSuggestion(query, locale)
    if (suggestion) {
      terms.push(suggestion.label({}, { locale: 'zh' }))
    }
  }
  return terms
}
