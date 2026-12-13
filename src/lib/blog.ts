import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import type { Locale } from './i18n/routing'
import { LOCALES } from './i18n/routing'

export type BlogToolKey = 'color' | 'hair' | 'lens' | 'pose' | 'prompt'

export interface PostMetadata {
  category?: string
  cover?: string
  coverAlt?: string
  coverAspectRatio?: number
  date: string
  description: string
  title: string
  tools?: BlogToolKey[]
}

export interface BlogPost extends PostMetadata {
  filename: string
  locale: Locale
  readingTime?: string
  slug: string
}

export const BLOG_CATEGORIES = ['姿势', '色彩', '镜头', '提示词'] as const

const categoryLabels = new Map<string, () => string>([
  ['姿势', m.view_pose],
  ['色彩', m.facet_blog_color],
  ['镜头', m.facet_blog_lens],
  ['提示词', m.case_gallery_prompt],
])
export function blogCategory(label: string) {
  return categoryLabels.get(label)?.() ?? label
}

// Import only the named exports so article bodies stay in lazy chunks.
const metadata = import.meta.glob<PostMetadata>('../../content/blog/*.mdx', {
  eager: true,
  import: 'frontmatter',
  query: '?metadata',
})
const readingTimes = import.meta.glob<{ minutes: number }>(
  '../../content/blog/*.mdx',
  { eager: true, import: 'readingTime', query: '?metadata' }
)

const editions = Object.entries(metadata)
  .map(([path, post]) => {
    const filename = path.slice(path.lastIndexOf('/') + 1)
    const stem = filename.slice(0, -4)
    const locale = LOCALES.find((lang) => stem.endsWith(`.${lang}`)) ?? 'zh'
    return {
      ...post,
      filename,
      readingMinutes: Math.ceil(readingTimes[path].minutes),
      slug: locale === 'zh' ? stem : stem.slice(0, -3),
      locale,
    }
  })
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))

export const blogPosts = editions.filter((post) => post.locale === 'zh')
export function articleLocales(slug: string) {
  return LOCALES.filter((locale) =>
    editions.some((post) => post.slug === slug && post.locale === locale)
  )
}
export function localizedPosts(locale: Locale = getLocale()): BlogPost[] {
  const minutes = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'minute',
    unitDisplay: 'long',
  })
  return blogPosts.map((base) => {
    const { readingMinutes, ...edition } =
      editions.find(
        (post) => post.slug === base.slug && post.locale === locale
      ) ?? base
    return {
      ...edition,
      category: base.category,
      readingTime: readingMinutes ? minutes.format(readingMinutes) : undefined,
    }
  })
}
const extraCategories = blogPosts
  .map((post) => post.category)
  .filter(
    (category): category is string =>
      typeof category === 'string' &&
      category.length > 0 &&
      !(BLOG_CATEGORIES as readonly string[]).includes(category)
  )

export const blogCategories: readonly string[] = [
  ...BLOG_CATEGORIES,
  ...new Set(extraCategories),
]

export interface BlogSearch {
  category?: string
}

export function validateBlogSearch(
  search: Record<string, unknown>
): BlogSearch {
  const category =
    typeof search.category === 'string' &&
    blogCategories.includes(search.category)
      ? search.category
      : undefined
  return category ? { category } : {}
}

export function getBlogNeighbors(slug: string): {
  newer: BlogPost | null
  older: BlogPost | null
} {
  const posts = localizedPosts()
  const index = posts.findIndex((post) => post.slug === slug)
  if (index === -1) {
    return { newer: null, older: null }
  }
  return {
    newer: posts[index - 1] ?? null,
    older: posts[index + 1] ?? null,
  }
}
