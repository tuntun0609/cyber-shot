import { canonicalLinks } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { itemName } from './translations'
import type { ItemView } from './view'
import { CATEGORY_LABELS, itemImageAlt } from './view'

export function catalogItemHead({
  loaderData: item,
}: {
  loaderData?: ItemView
}) {
  if (!item) {
    return {}
  }
  const name = itemName(item)
  const shareSrc = item.imageSrc || item.thumbSrc
  return {
    links: canonicalLinks(item.category, item.id),
    meta: pageMeta(
      m.catalog_detail_title({
        category: CATEGORY_LABELS[item.category],
        name,
      }),
      m.catalog_detail_description({ name }),
      shareSrc ? { alt: itemImageAlt(item), src: shareSrc } : undefined
    ),
  }
}
