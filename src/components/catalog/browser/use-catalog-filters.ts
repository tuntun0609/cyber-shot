import { useNavigate, useSearch } from '@tanstack/react-router'
import { useCallback, useMemo } from 'react'
import {
  hairGroupOf,
  normalizeHairFilterTags,
} from '@/lib/catalog/browse/hair-facets'
import type { CatalogSearch, Filters } from '@/lib/catalog/browse/search'
import {
  DEFAULT_FILTERS,
  isGenderFilter,
  readFilters,
  writeFilters,
} from '@/lib/catalog/browse/search'
import type { BrowseCategory, BrowseItemView } from '@/lib/catalog/view'
import { catalogTagLabel, GENDER_LABELS } from '@/lib/catalog/view'
import { useLocale } from '@/lib/i18n/use-locale'
import * as m from '@/paraglide/messages'

const CATEGORY_PATHS = {
  hair: '/hair',
  pose: '/pose',
} as const satisfies Record<BrowseCategory, string>

export interface ActiveCondition {
  key: string
  label: string
  remove: () => void
}

export function useCatalogFilters(
  category: BrowseCategory,
  items: BrowseItemView[]
) {
  const search = useSearch({ from: '/_catalog' })
  const isHair = category === 'hair'
  const navigate = useNavigate()
  const locale = useLocale()
  const dictionary = useMemo(
    () =>
      new Map(
        items.flatMap((item) =>
          (item.tagEntries ?? []).map((tag) => [tag.zh, tag] as const)
        )
      ),
    [items]
  )
  const byId = useMemo(
    () =>
      new Map([...dictionary.values()].map((tag) => [`id:${tag.id}`, tag.zh])),
    [dictionary]
  )
  const decode = useCallback(
    (input: CatalogSearch) => {
      const state = readFilters(input)
      const decoded = state.tags.map((tag) => byId.get(tag) ?? tag)
      return {
        ...state,
        tags: isHair ? normalizeHairFilterTags(decoded) : decoded,
      }
    },
    [byId, isHair]
  )
  const filters = useMemo(() => decode(search), [decode, search])
  const { gender, query, tags } = filters

  const update = useCallback(
    (patch: (prev: Filters) => Filters) =>
      navigate({
        replace: true,
        resetScroll: false,
        search: (previous) => {
          const next = patch(decode(previous))
          return writeFilters({
            ...next,
            tags: next.tags.map((tag) => {
              const entry = dictionary.get(tag)
              return entry ? `id:${entry.id}` : tag
            }),
          })
        },
        to: CATEGORY_PATHS[category],
      }),
    [category, decode, dictionary, navigate]
  )

  const clearLengths = useCallback(
    () =>
      update((prev) => ({
        ...prev,
        tags: prev.tags.filter((tag) => hairGroupOf(tag) !== 'length'),
      })),
    [update]
  )
  const handleGenderSegment = useCallback(
    ([first]: unknown[]) => {
      if (typeof first === 'string' && isGenderFilter(first)) {
        update((prev) => ({ ...prev, gender: first }))
      }
    },
    [update]
  )
  const handleTag = useCallback(
    (value: string, checked: boolean) =>
      update((prev) => ({
        ...prev,
        tags: checked
          ? [...new Set([...prev.tags, value])]
          : prev.tags.filter((tag) => tag !== value),
      })),
    [update]
  )
  const handleQuery = useCallback(
    (text: string) => update((prev) => ({ ...prev, query: text })),
    [update]
  )
  const clearQuery = useCallback(() => handleQuery(''), [handleQuery])
  const clearGender = useCallback(
    () => update((prev) => ({ ...prev, gender: 'all' })),
    [update]
  )
  const clearAll = useCallback(
    () => update((prev) => ({ ...DEFAULT_FILTERS, view: prev.view })),
    [update]
  )
  const handleView = useCallback(
    ([first]: unknown[]) => {
      if (first === 'flat' || first === 'grouped') {
        update((prev) => ({ ...prev, view: first }))
      }
    },
    [update]
  )

  const activeConditions: ActiveCondition[] = []
  if (gender !== 'all') {
    activeConditions.push({
      key: 'gender',
      label: m.catalog_browser_gender({ v0: GENDER_LABELS[gender] }),
      remove: clearGender,
    })
  }
  for (const value of tags) {
    activeConditions.push({
      key: `tag-${value}`,
      label: catalogTagLabel(category, value, dictionary.get(value), locale),
      remove: () => handleTag(value, false),
    })
  }
  if (query) {
    activeConditions.push({
      key: 'query',
      label: m.catalog_browser_search({ v0: query }),
      remove: clearQuery,
    })
  }
  return {
    activeConditions,
    clearAll,
    clearLengths,
    clearQuery,
    dictionary,
    filters,
    handleGenderSegment,
    handleQuery,
    handleTag,
    handleView,
    search,
  }
}
