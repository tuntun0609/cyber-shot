import { hairKeyTags, hairLengthOf } from '@/lib/catalog/browse/hair-facets'
import type { Locale } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import type { CatalogTag, TranslatedItem } from './translations'
import { itemName, tagName, translated } from './translations'

export const CATEGORIES = ['hair', 'body', 'pose'] as const

export type Category = (typeof CATEGORIES)[number]

export const BROWSE_CATEGORY_ORDER = [
  'hair',
  'pose',
] as const satisfies readonly Category[]

export type BrowseCategory = (typeof BROWSE_CATEGORY_ORDER)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  get body() {
    return m.view_body()
  },
  get hair() {
    return m.view_hair()
  },
  get pose() {
    return m.view_pose()
  },
}

export const GENDER_LABELS: Record<ItemView['gender'], string> = {
  get any() {
    return m.number_field_row_any()
  },
  get female() {
    return m.catalog_browser_women()
  },
  get male() {
    return m.catalog_browser_men()
  },
}

export interface ItemView extends TranslatedItem {
  category: Category
  deprecated: boolean
  descriptionEn?: string
  descriptionJa?: string
  descriptionZh?: string
  gender: 'female' | 'male' | 'any'
  id: number
  imageAspectRatio?: number
  imageSrc: string
  name: string
  promptEn: string
  promptJa?: string
  promptZh: string
  skeletonSrc?: string
  tags: string[]
  thumbAspectRatio?: number
  thumbSrc: string
}

export interface CaseView {
  id: number
  imageSrc: string
  isFeatured: boolean
  prompt: string | null
}

export interface BrowseItemView extends ItemView {
  createdAt?: number
  likeCount: number
}

export const COPY_PROMPT_LABELS = {
  en: m.catalog_browser_copy_english,
  ja: m.catalog_browser_copy_japanese,
  zh: m.catalog_browser_copy_chinese,
} satisfies Record<Locale, () => string>

// 介绍只展示当前语言，避免正文和搜索摘要混入其他语言。
export function hairDescription(item: ItemView, locale: Locale) {
  if (item.category !== 'hair') {
    return
  }
  const descriptions = {
    en: item.descriptionEn,
    ja: item.descriptionJa,
    zh: item.descriptionZh,
  }
  return descriptions[locale]?.trim() || undefined
}

export function itemPrompts(
  item: Pick<ItemView, 'promptEn' | 'promptJa' | 'promptZh'>,
  preferred: Locale
) {
  const english = { locale: 'en', text: item.promptEn } as const
  const options: { locale: Locale; text: string }[] = [
    { locale: 'zh', text: item.promptZh },
    english,
  ]
  if (item.promptJa?.trim()) {
    options.push({ locale: 'ja', text: item.promptJa })
  }
  const selected =
    options.find((option) => option.locale === preferred) ?? english
  return { options, selected }
}

export function catalogTagLabel(
  category: Category,
  tag: string,
  entry: CatalogTag | undefined,
  locale = getLocale()
) {
  const length = category === 'hair' ? hairLengthOf(tag) : undefined
  return length?.label({}, { locale }) ?? translated(tag, entry, locale)
}

export function itemCardTagLine(
  item: Pick<ItemView, 'category' | 'tags' | 'tagEntries'>,
  locale = getLocale()
) {
  const tags =
    item.category === 'hair' ? hairKeyTags(item.tags) : item.tags.slice(0, 3)
  return tags
    .map((zh) =>
      catalogTagLabel(
        item.category,
        zh,
        item.tagEntries?.find((tag) => tag.zh === zh),
        locale
      )
    )
    .join(' · ')
}

export const CASE_STATUS_LABELS = {
  approved: '已通过',
  pending: '待审核',
  rejected: '未通过',
} as const

export interface AdminCaseView extends CaseView {
  authorId: string | null
  featuredPriority: number
  status: keyof typeof CASE_STATUS_LABELS
}

export function isCategory(value: string): value is Category {
  return CATEGORIES.some((category) => category === value)
}

export function isBrowseCategory(value: string): value is BrowseCategory {
  return BROWSE_CATEGORY_ORDER.some((category) => category === value)
}

const IMAGE_ALT_NOUNS: Record<Category, string> = {
  get body() {
    return m.view_body_reference()
  },
  get hair() {
    return m.view_three_view_hairstyle_reference()
  },
  get pose() {
    return m.view_portrait_pose_reference()
  },
}

// 给公开页面的素材图生成描述性 alt：名称 + 适用性别 + 图类型 + 关键标签
export function itemImageAlt(
  item: ItemView,
  kind: 'photo' | 'skeleton' = 'photo'
): string {
  if (kind === 'skeleton') {
    return m.view_pose_skeleton_black_on_white_mannequin_ref({
      v0: itemName(item),
    })
  }
  const subjects = {
    any: '',
    female: m.view_female(),
    male: m.view_male(),
  } as const
  const subject = subjects[item.gender]
  const parts = [itemName(item), `${subject}${IMAGE_ALT_NOUNS[item.category]}`]
  const tags = (item.tagEntries?.map(tagName) ?? item.tags)
    .slice(0, 3)
    .join('、')
  if (tags) {
    parts.push(tags)
  }
  return parts.join('，')
}
