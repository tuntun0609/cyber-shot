import { canonicalLinks } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { itemName } from './translations'
import type { ItemView } from './view'
import { CATEGORY_LABELS } from './view'

export function catalogItemHead({
  loaderData: item,
}: {
  loaderData?: ItemView
}) {
  if (!item) {
    return {}
  }
  return {
    links: canonicalLinks(item.category, item.id),
    meta: pageMeta(
      `${itemName(item)} · ${CATEGORY_LABELS[item.category]}`,
      m.catalog_detail_description({ name: itemName(item) })
    ),
  }
}
