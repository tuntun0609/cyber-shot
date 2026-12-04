export const CATEGORIES = ['hair', 'body', 'pose'] as const

export type Category = (typeof CATEGORIES)[number]

// 客户端组件只依赖这个文件，避免把 zod 和 JSON 数据打进浏览器包
export const CATEGORY_ORDER: readonly Category[] = ['hair', 'body', 'pose']

export const BROWSE_CATEGORY_ORDER = [
  'hair',
  'pose',
] as const satisfies readonly Category[]

export type BrowseCategory = (typeof BROWSE_CATEGORY_ORDER)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  body: '身材',
  hair: '发型',
  pose: '动作',
}

export const GENDER_LABELS: Record<ItemView['gender'], string> = {
  any: '不限',
  female: '女',
  male: '男',
}

export interface ItemView {
  category: Category
  deprecated: boolean
  gender: 'female' | 'male' | 'any'
  id: number
  imageAspectRatio?: number
  imageSrc: string
  name: string
  promptEn: string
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
  likeCount: number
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
  return (CATEGORY_ORDER as readonly string[]).includes(value)
}

export function isBrowseCategory(value: string): value is Category {
  return (BROWSE_CATEGORY_ORDER as readonly string[]).includes(value)
}

const IMAGE_ALT_NOUNS: Record<Category, string> = {
  body: '身材参考图',
  hair: '发型三视图参考图',
  pose: '人像姿势参考图',
}

// 给公开页面的素材图生成描述性 alt：名称 + 适用性别 + 图类型 + 关键标签
export function itemImageAlt(
  item: ItemView,
  kind: 'photo' | 'skeleton' = 'photo'
): string {
  if (kind === 'skeleton') {
    return `${item.name}姿势骨架图，黑线白底白模动作参考`
  }
  const subjects = { any: '', female: '女性', male: '男性' } as const
  const subject = subjects[item.gender]
  const parts = [item.name, `${subject}${IMAGE_ALT_NOUNS[item.category]}`]
  const tags = item.tags.slice(0, 3).join('、')
  if (tags) {
    parts.push(tags)
  }
  return parts.join('，')
}
