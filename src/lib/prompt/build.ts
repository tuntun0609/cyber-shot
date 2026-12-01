import type { Category } from '@/lib/catalog/view'
import type { ChoiceField, Lang, PromptSection, SectionKey } from './fields'
import { SECTIONS } from './fields'

export type PromptFormat = 'text' | 'json'

export interface SectionState {
  choices: Record<string, string[]>
  extra: string
  itemId?: number
}

export type PromptState = Record<SectionKey, SectionState>

export interface PromptConfig {
  format: PromptFormat
  lang: Lang
  state: PromptState
}

export interface CatalogPrompt {
  promptEn: string
  promptZh: string
}

export type ResolveItem = (
  category: Category,
  id: number
) => CatalogPrompt | undefined

const TRAILING_PUNCTUATION = /[\s。．.，,；;、]+$/u

const SYNTAX: Record<
  Lang,
  { colon: string; end: string; list: string; part: string }
> = {
  en: { colon: ': ', end: '.', list: ', ', part: ', ' },
  zh: { colon: '：', end: '。', list: '、', part: '，' },
}

export function cleanPromptText(text: string): string {
  return text.trim().replace(TRAILING_PUNCTUATION, '')
}

function createInitialState(withDefaults: boolean): PromptState {
  const entries = SECTIONS.map((section: PromptSection) => [
    section.key,
    {
      choices: Object.fromEntries(
        section.fields.map((field) => [
          field.key,
          withDefaults ? [...(field.defaultValue ?? [])] : [],
        ])
      ),
      extra: '',
    },
  ])
  return Object.fromEntries(entries) as PromptState
}

export const createDefaultState = () => createInitialState(true)
export const createEmptyState = () => createInitialState(false)

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizeChoices(field: ChoiceField, raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const valid = raw.filter(
    (id): id is string =>
      typeof id === 'string' && field.options.some((item) => item.id === id)
  )
  const unique = [...new Set(valid)]
  return field.multiple ? unique : unique.slice(0, 1)
}

// 读取 localStorage 中的旧状态：丢弃未知字段与选项，素材失效时静默清除
export function sanitizeState(
  raw: unknown,
  resolveItem: ResolveItem
): PromptState {
  const state = createDefaultState()
  if (!isRecord(raw)) {
    return state
  }
  for (const section of SECTIONS as readonly PromptSection[]) {
    const saved = raw[section.key]
    if (!isRecord(saved)) {
      continue
    }
    const choices = isRecord(saved.choices) ? saved.choices : {}
    const itemId =
      section.catalog &&
      typeof saved.itemId === 'number' &&
      resolveItem(section.catalog, saved.itemId)
        ? saved.itemId
        : undefined
    state[section.key as SectionKey] = {
      choices: Object.fromEntries(
        section.fields.map((field) => [
          field.key,
          sanitizeChoices(field, choices[field.key]),
        ])
      ),
      extra: typeof saved.extra === 'string' ? saved.extra : '',
      itemId,
    }
  }
  return state
}

export function sanitizePromptConfig(
  raw: unknown,
  resolveItem: ResolveItem
): PromptConfig {
  const saved = isRecord(raw) ? raw : {}
  return {
    format: saved.format === 'json' ? 'json' : 'text',
    lang: saved.lang === 'en' ? 'en' : 'zh',
    state: sanitizeState(saved.state, resolveItem),
  }
}

function selectedTexts(
  field: ChoiceField,
  state: SectionState,
  lang: Lang
): string[] {
  const ids = state.choices[field.key] ?? []
  return field.options
    .filter((item) => ids.includes(item.id))
    .map((item) => item.text[lang])
}

function catalogText(
  section: PromptSection,
  state: SectionState,
  lang: Lang,
  resolveItem: ResolveItem
): string {
  if (!(section.catalog && state.itemId !== undefined)) {
    return ''
  }
  const item = resolveItem(section.catalog, state.itemId)
  if (!item) {
    return ''
  }
  return cleanPromptText(lang === 'zh' ? item.promptZh : item.promptEn)
}

function sectionParts(
  section: PromptSection,
  state: SectionState,
  lang: Lang,
  resolveItem: ResolveItem
): string[] {
  const { list } = SYNTAX[lang]
  const parts = [catalogText(section, state, lang, resolveItem)]
  for (const field of section.fields) {
    const texts = selectedTexts(field, state, lang)
    if (texts.length > 0) {
      const joined = texts.join(list)
      parts.push(
        field.template ? field.template[lang].replace('{v}', joined) : joined
      )
    }
  }
  parts.push(cleanPromptText(state.extra))
  return parts.filter(Boolean)
}

export function buildText(
  state: PromptState,
  lang: Lang,
  resolveItem: ResolveItem
): string {
  const { colon, end, part } = SYNTAX[lang]
  return (SECTIONS as readonly PromptSection[])
    .flatMap((section) => {
      const parts = sectionParts(
        section,
        state[section.key as SectionKey],
        lang,
        resolveItem
      )
      return parts.length > 0
        ? [`${section.label[lang]}${colon}${parts.join(part)}${end}`]
        : []
    })
    .join('\n')
}

export function buildJson(
  state: PromptState,
  lang: Lang,
  resolveItem: ResolveItem
): string {
  const result: Record<string, Record<string, string | string[]>> = {}
  for (const section of SECTIONS as readonly PromptSection[]) {
    const sectionState = state[section.key as SectionKey]
    const block: Record<string, string | string[]> = {}
    const description = catalogText(section, sectionState, lang, resolveItem)
    if (description) {
      block.description = description
    }
    for (const field of section.fields) {
      const texts = selectedTexts(field, sectionState, lang)
      if (texts.length > 0) {
        block[field.key] = field.multiple ? texts : texts[0]
      }
    }
    const notes = cleanPromptText(sectionState.extra)
    if (notes) {
      block.notes = notes
    }
    if (Object.keys(block).length > 0) {
      result[section.jsonKey] = block
    }
  }
  return Object.keys(result).length > 0 ? JSON.stringify(result, null, 2) : ''
}

export function buildPrompt(
  state: PromptState,
  options: { format: PromptFormat; lang: Lang; resolveItem: ResolveItem }
): string {
  const build = options.format === 'json' ? buildJson : buildText
  return build(state, options.lang, options.resolveItem)
}
