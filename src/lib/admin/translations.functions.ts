import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '@/db/client'
import { itemTranslations, tagTranslations } from '@/db/schema'
import { readTags } from '@/lib/catalog/translations.server'
import { adminMiddleware } from './middleware'

export const loadTags = createServerFn()
  .middleware([adminMiddleware])
  .handler(async () => readTags(await getDb()))

const edit = z.object({
  kind: z.enum(['item', 'tag']),
  id: z.number().int().positive(),
  ja: z.string().trim().max(160),
  en: z.string().trim().max(160),
})
export const saveTranslations = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: z.infer<typeof edit>) => edit.parse(input))
  .handler(async ({ data }) => {
    const db = await getDb()
    const write = (locale: 'ja' | 'en') => {
      const value = data[locale]
      if (data.kind === 'tag') {
        return value
          ? db
              .insert(tagTranslations)
              .values({ tagId: data.id, locale, label: value })
              .onConflictDoUpdate({
                target: [tagTranslations.tagId, tagTranslations.locale],
                set: { label: value },
              })
          : db
              .delete(tagTranslations)
              .where(
                and(
                  eq(tagTranslations.tagId, data.id),
                  eq(tagTranslations.locale, locale)
                )
              )
      }
      return value
        ? db
            .insert(itemTranslations)
            .values({ itemId: data.id, locale, name: value })
            .onConflictDoUpdate({
              target: [itemTranslations.itemId, itemTranslations.locale],
              set: { name: value },
            })
        : db
            .delete(itemTranslations)
            .where(
              and(
                eq(itemTranslations.itemId, data.id),
                eq(itemTranslations.locale, locale)
              )
            )
    }
    await db.batch([write('ja'), write('en')])
  })
