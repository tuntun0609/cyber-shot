import { canonicalLinks } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import { itemName } from './translations'
import type { ItemView } from './view'
import {
  CATEGORY_LABELS,
  hairDescription,
  itemImageAlt,
  itemPrompts,
} from './view'

function hairSummary(item: ItemView, name: string) {
  const locale = getLocale()
  const { selected } = itemPrompts(item, locale)
  const source =
    hairDescription(item, locale) ??
    (selected.locale === locale ? selected.text.trim() : '')
  return source.replace(/\s+/gu, ' ') || m.catalog_detail_description({ name })
}

export function catalogItemHead({
  loaderData: item,
}: {
  loaderData?: ItemView
}) {
  if (!item) {
    return {}
  }
  const name = itemName(item)
  const hair = item.category === 'hair'
  const shareSrc = item.imageSrc || item.thumbSrc
  return {
    links: canonicalLinks(item.category, item.id),
    meta: pageMeta(
      hair
        ? m.hair_detail_title({ name })
        : m.catalog_detail_title({
            category: CATEGORY_LABELS[item.category],
            name,
          }),
      hair ? hairSummary(item, name) : m.catalog_detail_description({ name }),
      shareSrc ? { alt: itemImageAlt(item), src: shareSrc } : undefined
    ),
  }
}
