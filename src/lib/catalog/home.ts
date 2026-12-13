import type { Locale } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'
import { titlePhotos } from './home-data'
import type { ItemView } from './view'
import { isBrowseCategory } from './view'

export function isHomeItem(item: ItemView) {
  return !item.deprecated && isBrowseCategory(item.category)
}

// 标题里从左到右的素材 ID。中间一张在最前面。
const TITLE_PHOTOS = [2, 106, 22]
const suggestions = [
  { label: m.home_page_short, photos: [2, 106, 80] },
  { label: m.home_page_curls, photos: [2, 22, 80] },
  { label: m.home_page_braids, photos: [2, 66, 64] },
  { label: m.home_page_seated, photos: [39, 36, 46] },
  { label: m.home_page_chin, photos: [36, 46, 39] },
]

export function homeSuggestions(locale: Locale) {
  return suggestions.map(({ label }) => label({}, { locale }))
}

function findSuggestion(query: string, locale: Locale) {
  const term = query.toLowerCase()
  return suggestions.find(
    ({ label }) => label({}, { locale }).toLowerCase() === term
  )
}

export function homeTitlePhotos(query: string, locale: Locale) {
  const ids = findSuggestion(query, locale)?.photos ?? TITLE_PHOTOS
  return ids.flatMap((id) => titlePhotos.find((photo) => photo.id === id) ?? [])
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
