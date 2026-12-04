import { getLocale } from '@/paraglide/runtime'
import type { Locale } from '../i18n/routing'

export type Translations = Partial<Record<'en' | 'ja', string>>
export interface CatalogTag extends Translations {
  id: number
  zh: string
}
export interface TranslatedItem {
  name: string
  names?: Translations
  tagEntries?: CatalogTag[]
}

export function translated(
  zh: string,
  values?: Translations,
  locale: Locale = getLocale()
) {
  return (locale !== 'zh' && values?.[locale]?.trim()) || zh
}

export function itemName(item: TranslatedItem) {
  return translated(item.name, item.names)
}

export function tagName(tag: CatalogTag) {
  return translated(tag.zh, tag)
}

export function contentLanguage(
  values?: Translations,
  locale: Locale = getLocale()
) {
  return locale !== 'zh' && values?.[locale]?.trim() ? locale : 'zh-CN'
}

export function searchAliases(item: TranslatedItem) {
  return [
    item.name,
    ...Object.values(item.names ?? {}),
    ...(item.tagEntries ?? []).flatMap((tag) => [
      tag.zh,
      tag.en ?? '',
      tag.ja ?? '',
    ]),
  ]
}
