import { createFileRoute } from '@tanstack/react-router'
import { and, eq, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { catalogItems } from '@/db/schema'
import { articleLocales, blogPosts } from '@/lib/blog'
import { canonicalUrl } from '@/lib/canonical'
import { BROWSE_CATEGORY_ORDER } from '@/lib/catalog/view'
import type { Locale } from '@/lib/i18n/routing'
import { LANGUAGE_TAG, LOCALES } from '@/lib/i18n/routing'

function entries(
  path: (string | number)[],
  locales: readonly Locale[] = LOCALES
) {
  const alternate = locales
    .map(
      (locale) =>
        `<xhtml:link rel="alternate" hreflang="${LANGUAGE_TAG[locale]}" href="${canonicalUrl(locale, ...path)}"/>`
    )
    .join('')
  return locales
    .map(
      (locale) =>
        `<url><loc>${canonicalUrl(locale, ...path)}</loc>${alternate}</url>`
    )
    .join('\n')
}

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
    entries([]),
    ...BROWSE_CATEGORY_ORDER.map((category) => entries([category])),
    ...['color', 'lens', 'prompt'].map((tool) => entries(['tools', tool])),
    entries(['privacy']),
    entries(['blog']),
    ...blogPosts.map(({ slug }) =>
      entries(['blog', slug], articleLocales(slug))
    ),
    ...items.map(({ category, id }) => entries([category, id])),
  ]
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...urls,
      '</urlset>',
    ].join('\n'),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  )
}

export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: getSitemap } },
})
