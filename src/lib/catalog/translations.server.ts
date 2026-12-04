import { asc, eq } from 'drizzle-orm'
import type { Db } from '@/db'
import {
  catalogTags,
  itemTags,
  itemTranslations,
  tagTranslations,
} from '@/db/schema'
import type { CatalogTag, Translations } from './translations'

export async function readTags(db: Db): Promise<CatalogTag[]> {
  const rows = await db
    .select({
      id: catalogTags.id,
      zh: catalogTags.zh,
      locale: tagTranslations.locale,
      label: tagTranslations.label,
    })
    .from(catalogTags)
    .leftJoin(tagTranslations, eq(catalogTags.id, tagTranslations.tagId))
    .orderBy(asc(catalogTags.zh))
  const tags = new Map<number, CatalogTag>()
  for (const { id, zh, locale, label } of rows) {
    const tag = tags.get(id) ?? { id, zh }
    if (locale && label) {
      tag[locale] = label
    }
    tags.set(id, tag)
  }
  return [...tags.values()]
}

export async function readItemTranslations(db: Db, id?: number) {
  const [links, names] = await Promise.all([
    db
      .select({
        itemId: itemTags.itemId,
        id: catalogTags.id,
        zh: catalogTags.zh,
        locale: tagTranslations.locale,
        label: tagTranslations.label,
      })
      .from(itemTags)
      .innerJoin(catalogTags, eq(catalogTags.id, itemTags.tagId))
      .leftJoin(tagTranslations, eq(catalogTags.id, tagTranslations.tagId))
      .where(id === undefined ? undefined : eq(itemTags.itemId, id))
      .orderBy(asc(itemTags.itemId), asc(itemTags.position)),
    db
      .select()
      .from(itemTranslations)
      .where(id === undefined ? undefined : eq(itemTranslations.itemId, id)),
  ])
  const entries = new Map<number, Map<number, CatalogTag>>()
  const labels = new Map<number, Translations>()
  for (const { itemId, id: tagId, zh, locale, label } of links) {
    const tags = entries.get(itemId) ?? new Map<number, CatalogTag>()
    const tag = tags.get(tagId) ?? { id: tagId, zh }
    if (locale && label) {
      tag[locale] = label
    }
    tags.set(tagId, tag)
    entries.set(itemId, tags)
  }
  for (const { itemId, name, locale } of names) {
    labels.set(itemId, { ...labels.get(itemId), [locale]: name })
  }
  return (itemId: number) => ({
    names: labels.get(itemId) ?? {},
    tagEntries: [...(entries.get(itemId)?.values() ?? [])],
  })
}
