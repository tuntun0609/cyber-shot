import type { Category, ItemView } from '@/lib/catalog/view'
import type { PromptConfig, SectionState } from './build'
import { cleanPromptText, createEmptyState, isRecord } from './build'
import type { Lang, PromptField, PromptSection } from './fields'
import { readFieldNumber, SECTIONS } from './fields'

type ImportItem = Pick<
  ItemView,
  'category' | 'deprecated' | 'id' | 'promptEn' | 'promptZh'
>

interface ImportContext {
  items: readonly ImportItem[]
  languages: Set<Lang>
  warnings: string[]
}

interface ImportPreview {
  config: PromptConfig
  sections: string[]
  warnings: string[]
}

function readText(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new Error(`${path} 应为字符串。`)
  }
  return value.trim()
}

function readValues(value: unknown, path: string, multiple: boolean): string[] {
  if (!multiple) {
    return [readText(value, path)].filter(Boolean)
  }
  if (!Array.isArray(value)) {
    throw new Error(`${path} 应为字符串数组。`)
  }
  return value.map((text, i) => readText(text, `${path}[${i}]`)).filter(Boolean)
}

function noteLanguage(
  languages: Set<Lang>,
  text: string,
  zh: string,
  en: string
) {
  // 画幅、光圈等两种语言相同的值不参与判定。
  if (zh !== en) {
    languages.add(text === zh ? 'zh' : 'en')
  }
}

function restoreDescription(
  raw: unknown,
  category: Category,
  target: SectionState,
  context: ImportContext
): string[] {
  const path = `${category}.description`
  const text = readText(raw, path)
  const description = cleanPromptText(text)
  if (!description) {
    return []
  }
  const matches = context.items.filter(
    (item) =>
      !item.deprecated &&
      item.category === category &&
      (cleanPromptText(item.promptZh) === description ||
        cleanPromptText(item.promptEn) === description)
  )
  if (matches.length !== 1) {
    const reason = matches.length ? '匹配到多个素材' : '未匹配到在用素材'
    context.warnings.push(`${path}：${reason}，描述已保留在补充中。`)
    return [text]
  }
  const [match] = matches
  target.itemId = match.id
  noteLanguage(
    context.languages,
    description,
    cleanPromptText(match.promptZh),
    cleanPromptText(match.promptEn)
  )
  return []
}

function restoreField(
  field: PromptField,
  raw: unknown,
  path: string,
  target: SectionState,
  languages: Set<Lang>
): string[] {
  if (field.type === 'number') {
    const number = readFieldNumber(field, raw)
    if (number !== undefined) {
      target.choices[field.key] = [String(number)]
      return []
    }
    // 旧版年龄段是文字，保留在补充中，不推断为具体年龄。
    if (typeof raw === 'string' && (!raw.trim() || Number.isNaN(Number(raw)))) {
      return [raw.trim()].filter(Boolean)
    }
    throw new Error(`${path} 应为大于或等于 ${field.min} 的有限数值。`)
  }
  const ids = new Set<string>()
  const unmatched: string[] = []
  for (const value of readValues(raw, path, !!field.multiple)) {
    const option = field.options.find(
      ({ text }) => text.zh === value || text.en === value
    )
    if (option) {
      ids.add(option.id)
      noteLanguage(languages, value, option.text.zh, option.text.en)
    } else {
      unmatched.push(value)
    }
  }
  target.choices[field.key] = [...ids]
  return unmatched
}

function restoreBlock(
  section: PromptSection,
  block: Record<string, unknown>,
  target: SectionState,
  context: ImportContext
) {
  const extra: string[] = []
  for (const [key, raw] of Object.entries(block)) {
    if (key === 'notes') {
      continue
    }
    if (key === 'description' && section.catalog) {
      extra.push(...restoreDescription(raw, section.catalog, target, context))
      continue
    }
    const path = `${section.jsonKey}.${key}`
    const field = section.fields.find((entry) => entry.key === key)
    const unmatched = field
      ? restoreField(field, raw, path, target, context.languages)
      : readValues(raw, path, Array.isArray(raw))
    if (unmatched.length) {
      context.warnings.push(`${path}：${unmatched.join('、')} 已转为补充。`)
      extra.push(
        field ? unmatched.join('\n') : `${key}: ${unmatched.join(', ')}`
      )
    }
  }
  if (block.notes !== undefined) {
    const notes = readText(block.notes, `${section.jsonKey}.notes`)
    if (notes) {
      extra.push(notes)
    }
  }
  const text = extra.join('\n')
  const reference = section.referencePrompts?.find(
    (prompt) => cleanPromptText(prompt.text) === text
  )
  target.extra = reference?.text ?? text
  return (
    target.itemId !== undefined ||
    !!cleanPromptText(target.extra) ||
    Object.values(target.choices).some((ids) => ids.length > 0)
  )
}

export function parsePromptJson(
  source: string,
  items: readonly ImportItem[],
  currentLang: Lang
): ImportPreview {
  let raw: unknown
  try {
    raw = JSON.parse(source)
  } catch (cause) {
    throw new Error('JSON 语法有误，请检查引号、逗号和括号。', { cause })
  }
  if (!isRecord(raw)) {
    throw new Error('请粘贴以分块名称为键的 JSON 对象。')
  }
  const state = createEmptyState()
  const sections: string[] = []
  const context: ImportContext = { items, languages: new Set(), warnings: [] }
  for (const [key, block] of Object.entries(raw)) {
    const section = SECTIONS.find((entry) => entry.jsonKey === key)
    if (!section) {
      throw new Error(`无法识别分块「${key}」，请使用本页输出的 JSON 格式。`)
    }
    if (!isRecord(block)) {
      throw new Error(`${key} 应为包含字段的 JSON 对象。`)
    }
    if (restoreBlock(section, block, state[section.key], context)) {
      sections.push(section.label.zh)
    }
  }
  if (!sections.length) {
    throw new Error('没有可导入的内容，当前草稿不会被替换。')
  }
  const [detected] = context.languages
  const lang = context.languages.size === 1 ? detected : currentLang
  return {
    config: { format: 'json', lang, state },
    sections,
    warnings: context.warnings,
  }
}
