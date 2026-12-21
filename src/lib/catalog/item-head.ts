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

// 只对选定的搜索落地页使用独立文案。按素材原名校验，避免改名后继续使用旧文案。
const hairSnippets = new Map([
  [
    'en/29/碎盖',
    'See a textured mop top from the front, side and back. Download the three-view reference and copy an AI prompt for its rounded crown and piecey fringe.',
  ],
  [
    'ja/29/碎盖',
    '束感マッシュの正面・横・後ろ姿を三面図で比較。眉にかかる束感のある前髪や、耳まわりと襟足の短さがわかる参考画像をダウンロードし、AIイラスト用のプロンプトをコピーできます。',
  ],
  [
    'zh/27/栗子头',
    '查看栗子头的正面、侧面和背面三视图，对照弧形短刘海、顶部碎发和两侧渐短的轮廓。可下载原图，复制中英文 AI 发型提示词。',
  ],
  [
    'zh/95/薄齐刘海贴颊长卷发',
    '薄齐刘海怎么衔接贴颊长卷发？从正面、侧面和背面看刘海沿颧骨内收、发尾呈 S 形的层次。下载发型三视图，复制中英文 AI 绘画提示词。',
  ],
])

function hairSummary(item: ItemView, name: string) {
  const locale = getLocale()
  const snippet = hairSnippets.get(`${locale}/${item.id}/${item.name}`)
  if (snippet && !item.deprecated) {
    return snippet
  }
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
