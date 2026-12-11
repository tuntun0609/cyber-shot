import type { Locale } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'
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
}

const FEATURED_IDS = {
  hair: [2, 22, 30],
  pose: [39, 46, 36],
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
  const picks = preferred.flatMap((id) => live.filter((item) => item.id === id))
  const rest = live.filter((item) => !preferred.includes(item.id))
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

// 译名或日文提示词尚未补齐时，快捷搜索仍能匹配原始中文素材。
const suggestionLabels = [
  m.home_page_short,
  m.home_page_curls,
  m.home_page_braids,
  m.home_page_seated,
  m.home_page_chin,
]

export function homeSuggestions(locale: Locale) {
  return suggestionLabels.map((label) => label({}, { locale }))
}

export function homeSearchTerms(query: string, locale: Locale) {
  const terms = [query]
  if (locale !== 'zh') {
    const label = suggestionLabels.find(
      (word) => word({}, { locale }).toLowerCase() === query.toLowerCase()
    )
    if (label) {
      terms.push(label({}, { locale: 'zh' }))
    }
  }
  return terms
}
