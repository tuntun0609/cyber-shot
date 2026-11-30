export type BlogToolKey = 'color' | 'hair' | 'lens' | 'pose' | 'prompt'

export interface PostMetadata {
  category?: string
  cover?: string
  coverAlt?: string
  date: string
  description: string
  readingTime?: string
  title: string
  tools?: BlogToolKey[]
}

export interface BlogPost extends PostMetadata {
  slug: string
}

export const BLOG_CATEGORIES = ['姿势', '色彩', '镜头', '提示词'] as const

const metadata = import.meta.glob<PostMetadata>('../../content/blog/*.mdx', {
  eager: true,
  import: 'frontmatter',
  // Keep this import separate so article bodies can stay in lazy chunks.
  query: '?metadata',
})

export const blogPosts: readonly BlogPost[] = Object.entries(metadata)
  .map(([path, post]) => ({
    ...post,
    slug: path.slice(path.lastIndexOf('/') + 1, -'.mdx'.length),
  }))
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))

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
  const index = blogPosts.findIndex((post) => post.slug === slug)
  if (index === -1) {
    return { newer: null, older: null }
  }
  return {
    newer: blogPosts[index - 1] ?? null,
    older: blogPosts[index + 1] ?? null,
  }
}
