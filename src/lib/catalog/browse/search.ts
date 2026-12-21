import { searchAliases } from '@/lib/catalog/translations'
import type { BrowseItemView, ItemView } from '@/lib/catalog/view'
import { hairFacetTags } from './hair-facets'

const WHITESPACE_PATTERN = /\s+/u

export const GENDER_FILTERS = ['all', 'female', 'male'] as const
export type GenderFilter = (typeof GENDER_FILTERS)[number]
export const HAIR_VIEWS = ['grouped', 'flat', 'popular', 'newest'] as const
export type CatalogView = (typeof HAIR_VIEWS)[number]

export function isCatalogView(value: unknown): value is CatalogView {
  return HAIR_VIEWS.some((view) => value === view)
}

export function orderHair<
  T extends Pick<BrowseItemView, 'id' | 'createdAt' | 'likeCount'>,
>(items: T[], view: CatalogView) {
  if (view === 'popular') {
    return [...items].sort((a, b) => b.likeCount - a.likeCount)
  }
  if (view === 'newest') {
    return [...items].sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0) || b.id - a.id
    )
  }
  return items
}

export interface Filters {
  gender: GenderFilter
  query: string
  tags: string[]
  view: CatalogView
}

export const DEFAULT_FILTERS: Filters = {
  gender: 'all',
  query: '',
  tags: [],
  view: 'grouped',
}

export interface CatalogSearch {
  g?: string
  q?: string
  t?: string
  v?: string
}

export function validateCatalogSearch(
  search: Record<string, unknown>
): CatalogSearch {
  const { g: gender, q: query, t: tags, v: view } = search
  return {
    g: typeof gender === 'string' ? gender : undefined,
    q: typeof query === 'string' ? query : undefined,
    t: typeof tags === 'string' ? tags : undefined,
    v: typeof view === 'string' ? view : undefined,
  }
}

export function isGenderFilter(
  value: string | undefined
): value is GenderFilter {
  return GENDER_FILTERS.some((filter) => filter === value)
}

export function readFilters(search: CatalogSearch): Filters {
  const { g: gender, q: query, t: tags, v: view } = search
  return {
    gender: isGenderFilter(gender) ? gender : DEFAULT_FILTERS.gender,
    query: query ?? '',
    tags: tags?.split(',').filter(Boolean) ?? [],
    view: isCatalogView(view) ? view : DEFAULT_FILTERS.view,
  }
}

export function writeFilters(filters: Filters): CatalogSearch {
  return {
    g: filters.gender === 'all' ? undefined : filters.gender,
    q: filters.query || undefined,
    t: filters.tags.length > 0 ? filters.tags.join(',') : undefined,
    v: filters.view === DEFAULT_FILTERS.view ? undefined : filters.view,
  }
}

export function matchesGender(item: ItemView, gender: GenderFilter) {
  return gender === 'all' || item.gender === 'any' || item.gender === gender
}

export function itemFacetTags(item: Pick<ItemView, 'category' | 'tags'>) {
  return item.category === 'hair' ? hairFacetTags(item.tags) : item.tags
}

export function matchesQueryWords(
  query: string,
  fields: readonly string[]
): boolean {
  const words = query.toLowerCase().split(WHITESPACE_PATTERN).filter(Boolean)
  if (words.length === 0) {
    return true
  }
  const haystack = fields.join(' ').toLowerCase()
  return words.every((word) => haystack.includes(word))
}

export function matchesItemQuery(
  item: ItemView,
  query: string,
  facetTags = itemFacetTags(item)
) {
  if (!query) {
    return true
  }
  return matchesQueryWords(query, [
    String(item.id),
    ...searchAliases(item),
    item.promptZh,
    item.promptEn,
    item.promptJa ?? '',
    ...item.tags,
    ...facetTags,
  ])
}
