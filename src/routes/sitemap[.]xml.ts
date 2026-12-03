import { createFileRoute } from '@tanstack/react-router'
import { and, eq, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { catalogItems } from '@/db/schema'
import { blogPosts } from '@/lib/blog'
import { BROWSE_CATEGORY_ORDER } from '@/lib/catalog/view'

const SITE_ORIGIN = 'https://cyber-shot.tuntun.site'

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

  const paths = [
    '/',
    ...BROWSE_CATEGORY_ORDER.map((category) => `/${category}`),
    '/tools/color',
    '/tools/lens',
    '/tools/prompt',
    '/privacy',
    '/blog',
    ...blogPosts.map(({ slug }) => `/blog/${encodeURIComponent(slug)}`),
    ...items.map(({ category, id }) => `/${category}/${id}`),
  ]
  const urls = paths.map(
    (path) => `  <url><loc>${SITE_ORIGIN}${path}</loc></url>`
  )
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
    ].join('\n'),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  )
}

export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: getSitemap } },
})
