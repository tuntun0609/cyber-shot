interface PostMetadata {
  date: string
  description: string
  title: string
}

const metadata = import.meta.glob<PostMetadata>('../../content/blog/*.mdx', {
  eager: true,
  import: 'frontmatter',
  // Keep this import separate so article bodies can stay in lazy chunks.
  query: '?metadata',
})

export const blogPosts = Object.entries(metadata)
  .map(([path, post]) => ({
    ...post,
    slug: path.slice(path.lastIndexOf('/') + 1, -'.mdx'.length),
  }))
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
