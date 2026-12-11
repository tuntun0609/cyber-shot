import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getAi, getDb } from '@/db/client'
import { tagTranslations } from '@/db/schema'
import { adminMiddleware } from '@/lib/admin/auth/middleware'
import { readTags } from '@/lib/catalog/translations.server'
import { generateItemName, writeItemName } from './item-names.server'
import type { NameSuggestionInput } from './schema'
import { nameSuggestionSchema, TRANSLATED_NAME_MAX } from './schema'

export const loadTags = createServerFn()
  .middleware([adminMiddleware])
  .handler(async () => readTags(await getDb()))

export const suggestItemName = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: NameSuggestionInput) => nameSuggestionSchema.parse(input))
  .handler(async ({ data }) => generateItemName(await getAi(), data))

const edit = z.object({
  kind: z.enum(['item', 'tag']),
  id: z.number().int().positive(),
  ja: z.string().trim().max(TRANSLATED_NAME_MAX),
  en: z.string().trim().max(TRANSLATED_NAME_MAX),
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
      return writeItemName(db, data.id, locale, value)
    }
    await db.batch([write('ja'), write('en')])
  })
