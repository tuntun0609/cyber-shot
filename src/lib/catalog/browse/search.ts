import { searchAliases } from '@/lib/catalog/translations'
import type { ItemView } from '@/lib/catalog/view'
import { hairFacetTags } from './hair-facets'

const WHITESPACE_PATTERN = /\s+/u

export const GENDER_FILTERS = ['all', 'female', 'male'] as const
export type GenderFilter = (typeof GENDER_FILTERS)[number]
export type CatalogView = 'grouped' | 'flat'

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
    view: view === 'flat' ? 'flat' : DEFAULT_FILTERS.view,
  }
}

export function writeFilters(filters: Filters): CatalogSearch {
  return {
    g: filters.gender === 'all' ? undefined : filters.gender,
    q: filters.query || undefined,
    t: filters.tags.length > 0 ? filters.tags.join(',') : undefined,
    v: filters.view === 'flat' ? 'flat' : undefined,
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
