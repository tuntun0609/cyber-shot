import { createFileRoute } from '@tanstack/react-router'
import { and, eq, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { catalogItems } from '@/db/schema'
import { blogPosts } from '@/lib/blog'
import { canonicalUrl } from '@/lib/canonical'
import { BROWSE_CATEGORY_ORDER } from '@/lib/catalog/view'

async function getSitemap() {
  const db = await getDb()
  const items = await db
    .select({ category: catalogItems.category, id: catalogItems.id })
    .from(catalogItems)
    .where(
      and(
        eq(catalogItems.deprecated, false),
        inArray(catalogItems.category, BROWSE_CATEGORY_ORDER)
      )
    )
    .orderBy(catalogItems.id)

  const urls = [
    canonicalUrl(),
    ...BROWSE_CATEGORY_ORDER.map((category) => canonicalUrl(category)),
    canonicalUrl('tools', 'color'),
    canonicalUrl('tools', 'lens'),
    canonicalUrl('tools', 'prompt'),
    canonicalUrl('privacy'),
    canonicalUrl('blog'),
    ...blogPosts.map(({ slug }) => canonicalUrl('blog', slug)),
    ...items.map(({ category, id }) => canonicalUrl(category, id)),
  ]
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((url) => `  <url><loc>${url}</loc></url>`),
      '</urlset>',
    ].join('\n'),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  )
}

export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: getSitemap } },
})
