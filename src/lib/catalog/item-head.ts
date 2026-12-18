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

const SENTENCE_END = /[。.!?！？…]$/u
const TRAILING_PUNCTUATION = /[\s,，、。.!?！？]+$/u

function hairSummary(item: ItemView, name: string) {
  const locale = getLocale()
  const { selected } = itemPrompts(item, locale)
  const source =
    hairDescription(item, locale) ??
    (selected.locale === locale ? selected.text.trim() : '')
  if (!source) {
    return m.catalog_detail_description({ name })
  }

  // 正文保持完整，摘要为网站说明和分隔空格预留空间。
  const text = source.replace(/\s+/gu, ' ')
  const site = m.hair_detail_site()
  const available = (locale === 'en' ? 160 : 100) - Array.from(site).length - 1
  const chars = Array.from(text)
  if (chars.length <= available) {
    const stop = locale === 'en' ? '.' : '。'
    const complete = chars.length === available || SENTENCE_END.test(text)
    return `${text}${complete ? '' : stop} ${site}`
  }

  let end = available - 1
  if (locale === 'en' && chars[end] !== ' ') {
    const boundary = chars.lastIndexOf(' ', end)
    if (boundary > 0) {
      end = boundary
    }
  }
  const excerpt = chars.slice(0, end).join('').replace(TRAILING_PUNCTUATION, '')
  return `${excerpt}… ${site}`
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
