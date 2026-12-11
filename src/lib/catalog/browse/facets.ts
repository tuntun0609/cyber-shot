import type { BrowseCategory } from '@/lib/catalog/view'
import type { Locale } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'
import { HAIR_TAG_GROUPS, hairGroupOf } from './hair-facets'

export interface FacetGroup {
  defaultCollapsed?: boolean
  key: string
  label: string
  tags: readonly string[]
}

interface TaggedItem {
  facetTags: string[]
}

export function facetGroups(
  items: TaggedItem[],
  category: BrowseCategory,
  locale: Locale
): FacetGroup[] {
  const available = new Set(items.flatMap((item) => item.facetTags))
  if (category === 'pose') {
    return [
      {
        key: 'tags',
        label: m.catalog_browser_tags({}, { locale }),
        tags: [...available],
      },
    ]
  }

  const groups: FacetGroup[] = []
  for (const group of HAIR_TAG_GROUPS) {
    if (group.key === 'length') {
      continue
    }
    const tags = group.tags.filter((tag) => available.has(tag))
    if (tags.length) {
      groups.push({ ...group, tags, defaultCollapsed: group.key === 'style' })
    }
  }
  const other = [...available].filter((tag) => hairGroupOf(tag) === 'other')
  if (other.length) {
    groups.push({
      key: 'other',
      label: m.catalog_browser_other({}, { locale }),
      tags: other,
    })
  }
  return groups
}

export function filterByTags<T extends TaggedItem>(
  items: T[],
  selected: readonly string[],
  category: BrowseCategory
) {
  // 发型同组任选、跨组同时满足。姿势的每个标签都是独立条件。
  const groups = new Map<string, string[]>()
  for (const tag of selected) {
    const key = category === 'hair' ? hairGroupOf(tag) : tag
    const options = groups.get(key) ?? []
    options.push(tag)
    groups.set(key, options)
  }

  const conditions = [...groups].map(([key, options]) => ({ key, options }))
  const visible: T[] = []
  const counts = new Map<string, number>()
  for (const item of items) {
    const missing = conditions.filter(
      ({ options }) => !options.some((tag) => item.facetTags.includes(tag))
    )
    if (!missing.length) {
      visible.push(item)
    } else if (category === 'pose' || missing.length > 1) {
      continue
    }
    // 一个发型只差一组时，仍计入这一组的可选数量。
    for (const tag of item.facetTags) {
      if (!missing.length || hairGroupOf(tag) === missing[0].key) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
  }
  return { counts, visible }
}
