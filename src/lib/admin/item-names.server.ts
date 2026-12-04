import { and, eq } from 'drizzle-orm'
import type { Db } from '@/db'
import { itemTranslations } from '@/db/schema'
import type { Translations } from '@/lib/catalog/translations'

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
