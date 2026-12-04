import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import type { Db } from '@/db'
import { itemTranslations } from '@/db/schema'
import type { Translations } from '@/lib/catalog/translations'
import type { NameSuggestionInput } from './schema'
import { TRANSLATED_NAME_MAX } from './schema'

const translationResult = z.object({
  translated_text: z.string().trim().min(1).max(TRANSLATED_NAME_MAX),
})

export async function generateItemName(
  ai: Pick<Ai, 'run'>,
  { source, target }: NameSuggestionInput
) {
  const result = await ai.run('@cf/meta/m2m100-1.2b', {
    source_lang: 'zh',
    target_lang: target,
    text: source,
  })
  const parsed = translationResult.safeParse(result)
  if (!parsed.success) {
    throw new Error('未获得可用的候选译名')
  }
  return parsed.data.translated_text
}

export function writeItemName(
  db: Db,
  itemId: number,
  locale: keyof Translations,
  name: string
) {
  return name
    ? db
        .insert(itemTranslations)
        .values({ itemId, locale, name })
        .onConflictDoUpdate({
          target: [itemTranslations.itemId, itemTranslations.locale],
          set: { name },
        })
    : db
        .delete(itemTranslations)
        .where(
          and(
            eq(itemTranslations.itemId, itemId),
            eq(itemTranslations.locale, locale)
          )
        )
}
