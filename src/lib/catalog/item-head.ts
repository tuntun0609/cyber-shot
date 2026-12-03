import { canonicalLink } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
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
    links: [canonicalLink(item.category, item.id)],
    meta: pageMeta(
      `${item.name} · ${CATEGORY_LABELS[item.category]}`,
      item.promptZh
    ),
  }
}
