import { asc, eq } from 'drizzle-orm'
import type { Db } from '@/db'
import {
  catalogTags,
  itemTags,
  itemTranslations,
  tagTranslations,
} from '@/db/schema'
import type { CatalogTag, Translations } from './translations'

export function translateTags(
  tags: (typeof catalogTags.$inferSelect)[],
  labels: (typeof tagTranslations.$inferSelect)[]
) {
  const byId = new Map<number, CatalogTag>(
    tags.map((tag) => [tag.id, { ...tag }])
  )
  for (const { tagId, locale, label } of labels) {
    const tag = byId.get(tagId)
    if (tag && label) {
      tag[locale] = label
    }
  }
  return [...byId.values()]
}

export async function readTags(db: Db) {
  const [tags, labels] = await db.batch([
    db.select().from(catalogTags).orderBy(asc(catalogTags.zh)),
    db.select().from(tagTranslations),
  ])
  return translateTags(tags, labels)
}

export async function readItemTranslations(db: Db, id: number) {
  const [links, names] = await Promise.all([
    db
      .select({
        id: catalogTags.id,
        zh: catalogTags.zh,
        locale: tagTranslations.locale,
        label: tagTranslations.label,
      })
      .from(itemTags)
      .innerJoin(catalogTags, eq(catalogTags.id, itemTags.tagId))
      .leftJoin(tagTranslations, eq(catalogTags.id, tagTranslations.tagId))
      .where(eq(itemTags.itemId, id))
      .orderBy(asc(itemTags.position)),
    db.select().from(itemTranslations).where(eq(itemTranslations.itemId, id)),
  ])
  const tags = new Map<number, CatalogTag>()
  for (const { id: tagId, zh, locale, label } of links) {
    const tag = tags.get(tagId) ?? { id: tagId, zh }
    if (locale && label) {
      tag[locale] = label
    }
    tags.set(tagId, tag)
  }
  const translations: Translations = {}
  for (const { name, locale } of names) {
    translations[locale] = name
  }
  return { names: translations, tagEntries: [...tags.values()] }
}
