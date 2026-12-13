import {
  ChevronDownIcon,
  LibraryIcon,
  RotateCcwIcon,
  XIcon,
} from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CopyButton } from '@/components/catalog/copy-button'
import { ItemImage } from '@/components/catalog/item-image'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { GenderFilter } from '@/lib/catalog/browse/search'
import { itemName } from '@/lib/catalog/translations'
import type { Category, ItemView } from '@/lib/catalog/view'
import { CATEGORY_LABELS } from '@/lib/catalog/view'
import { useLocale } from '@/lib/i18n/use-locale'
import type {
  PromptConfig,
  PromptFormat,
  PromptState,
  SectionState,
} from '@/lib/prompt/build'
import {
  buildPrompt,
  createDefaultState,
  sanitizePromptConfig,
} from '@/lib/prompt/build'
import type {
  Lang,
  PromptField,
  PromptSection,
  SectionKey,
} from '@/lib/prompt/fields'
import { readFieldNumber, SECTIONS } from '@/lib/prompt/fields'
import { fieldLabel } from '@/lib/prompt/ui-label'
import { PROMPT_DRAFT_KEY, readPromptDraft } from '@/lib/prompt/versions'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import { CatalogPicker } from './catalog-picker'
import { HairImageCopy } from './hair-image-copy'
import { NumberFieldRow } from './number-field-row'
import { PromptJsonImport } from './prompt-json-import'
import { PromptVersions } from './prompt-versions'
import { PromptWorkspace } from './prompt-workspace'
import { promptSectionId } from './use-prompt-navigation'

type SectionPatch =
  | Partial<SectionState>
  | ((prev: SectionState) => Partial<SectionState>)

const LANG_OPTIONS: { label: string; value: Lang }[] = [
  { label: '中文', value: 'zh' },
  { label: 'English', value: 'en' },
]

const FORMAT_OPTIONS: { label: string; value: PromptFormat }[] = [
  {
    get label() {
      return m.prompt_tool_text()
    },
    value: 'text',
  },
  { label: 'JSON', value: 'json' },
]

const SELECTED_CHIP =
  'aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary'

function filledCount(section: PromptSection, state: SectionState): number {
  const choices = section.fields.reduce((sum, field) => {
    const ids = state.choices[field.key] ?? []
    if (
      field.type === 'number' &&
      readFieldNumber(field, ids[0]) === undefined
    ) {
      return sum
    }
    return sum + ids.length
  }, 0)
  return (
    choices +
    (state.itemId === undefined ? 0 : 1) +
    (state.extra.trim() ? 1 : 0)
  )
}

function FieldRow({
  field,
  onChange,
  value,
}: {
  field: PromptField
  onChange: (key: string, value: string[]) => void
  value: string[]
}) {
  const handleChange = useCallback(
    (next: string[]) => onChange(field.key, next),
    [field.key, onChange]
  )
  if (field.type === 'number') {
    return (
      <NumberFieldRow
        field={field}
        onChange={handleChange}
        value={value[0] ?? ''}
      />
    )
  }
  return (
    <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start'>
      <span className='text-muted-foreground pt-1 text-sm'>
        {fieldLabel(field.label)}
        {field.multiple ? (
          <span className='text-xs'>{m.prompt_tool_multiple()}</span>
        ) : null}
      </span>
      <ToggleGroup
        aria-label={fieldLabel(field.label)}
        className='flex-wrap'
        multiple={field.multiple}
        onValueChange={handleChange}
        size='sm'
        spacing={1}
        value={value}
        variant='outline'
      >
        {field.options.map((option) => (
          <ToggleGroupItem
            className={SELECTED_CHIP}
            key={option.id}
            value={option.id}
          >
            {fieldLabel(option.label)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

function CatalogRow({
  category,
  hasItems,
  item,
  onClear,
  onPick,
}: {
  category: Category
  hasItems: boolean
  item?: ItemView
  onClear: () => void
  onPick: (category: Category) => void
}) {
  const label = CATEGORY_LABELS[category]
  const handlePick = useCallback(() => onPick(category), [category, onPick])
  return (
    <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-center'>
      <span className='text-muted-foreground text-sm'>
        {label}
        {m.prompt_tool_resource()}
      </span>
      {item ? (
        <div className='flex items-center gap-3'>
          <span className='bg-muted ring-foreground/10 relative block aspect-3/4 w-12 shrink-0 overflow-hidden rounded-lg ring-1'>
            <ItemImage
              alt=''
              aspectRatio={item.thumbAspectRatio ?? 3 / 4}
              className={item.category === 'pose' ? 'bg-white' : undefined}
              fit={item.category === 'pose' ? 'contain' : 'cover'}
              sizes='48px'
              src={item.thumbSrc}
            />
          </span>
          <span className='min-w-0 flex-1 truncate text-sm font-medium'>
            {itemName(item)}
          </span>
          <Button onClick={handlePick} size='sm' variant='outline'>
            {m.prompt_tool_change()}
          </Button>
          <Button
            aria-label={m.prompt_tool_remove_resource({ v0: String(label) })}
            onClick={onClear}
            size='icon-sm'
            variant='ghost'
          >
            <XIcon />
          </Button>
        </div>
      ) : (
        <div>
          <Button
            disabled={!hasItems}
            onClick={handlePick}
            size='sm'
            variant='outline'
          >
            <LibraryIcon />
            {hasItems
              ? m.prompt_tool_choose_from_library({ v0: String(label) })
              : m.prompt_tool_no_resources_yet()}
          </Button>
        </div>
      )}
    </div>
  )
}

function SectionCard({
  catalogItems,
  index,
  lang,
  onChange,
  onPick,
  section,
  state,
}: {
  catalogItems: ItemView[]
  index: number
  lang: Lang
  onChange: (key: SectionKey, patch: SectionPatch) => void
  onPick: (category: Category) => void
  section: PromptSection
  state: SectionState
}) {
  const key = section.key as SectionKey
  const count = filledCount(section, state)
  const handleField = useCallback(
    (fieldKey: string, value: string[]) =>
      onChange(key, (prev) => ({
        choices: { ...prev.choices, [fieldKey]: value },
      })),
    [key, onChange]
  )
  const handleExtra = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) =>
      onChange(key, { extra: event.currentTarget.value }),
    [key, onChange]
  )
  const handleReference = useCallback(
    ([extra]: string[]) => {
      if (extra !== undefined) {
        onChange(key, { extra })
      }
    },
    [key, onChange]
  )
  const handleClear = useCallback(
    () => onChange(key, { itemId: undefined }),
    [key, onChange]
  )
  const item = section.catalog
    ? catalogItems.find(
        (candidate) =>
          candidate.category === section.catalog &&
          candidate.id === state.itemId
      )
    : undefined

  return (
    <details
      className='bg-card ring-foreground/8 group rounded-3xl ring-1'
      open={key !== 'reference'}
    >
      <summary
        className='flex cursor-pointer scroll-mt-(--prompt-anchor-top) list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden'
        id={promptSectionId(key)}
      >
        <span className='text-muted-foreground w-5 text-sm tabular-nums'>
          {index + 1}
        </span>
        <h2 className='font-medium'>{fieldLabel(section.label.zh)}</h2>
        {count > 0 ? <Badge variant='secondary'>{count}</Badge> : null}
        <ChevronDownIcon className='text-muted-foreground ml-auto size-4 transition-transform group-open:rotate-180' />
      </summary>
      <div className='space-y-3 px-5 pb-5'>
        {section.catalog ? (
          <CatalogRow
            category={section.catalog}
            hasItems={catalogItems.some(
              (candidate) => candidate.category === section.catalog
            )}
            item={item}
            onClear={handleClear}
            onPick={onPick}
          />
        ) : null}
        {section.fields.map((field) => (
          <FieldRow
            field={field}
            key={field.key}
            onChange={handleField}
            value={state.choices[field.key] ?? []}
          />
        ))}
        {section.referencePrompts ? (
          <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start'>
            <span className='text-muted-foreground pt-1 text-sm'>
              {m.prompt_tool_suggested_prompts()}
            </span>
            <div className='space-y-2'>
              <ToggleGroup
                aria-label={m.prompt_tool_suggested_prompts()}
                className='flex-wrap'
                onValueChange={handleReference}
                size='sm'
                spacing={1}
                value={state.extra ? [state.extra] : []}
                variant='outline'
              >
                {section.referencePrompts.map((prompt) => (
                  <ToggleGroupItem
                    aria-controls={`prompt-${key}-extra`}
                    className={SELECTED_CHIP}
                    key={prompt.label}
                    title={lang === 'zh' ? prompt.text : prompt.en}
                    value={lang === 'zh' ? prompt.text : prompt.en}
                  >
                    {fieldLabel(prompt.label)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <p className='text-muted-foreground text-xs'>
                {m.prompt_tool_select_one_to_replace_the_notes_below_then()}
              </p>
            </div>
          </div>
        ) : null}
        <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start'>
          <span className='text-muted-foreground pt-2 text-sm'>
            {m.prompt_tool_notes()}
          </span>
          <Textarea
            aria-label={m.prompt_tool_notes_260({
              v0: String(fieldLabel(section.label.zh)),
            })}
            className='min-h-10'
            id={`prompt-${key}-extra`}
            onChange={handleExtra}
            placeholder={fieldLabel(section.extraPlaceholder)}
            value={state.extra}
          />
        </div>
      </div>
    </details>
  )
}

function genderFilter(state: PromptState): GenderFilter {
  const [gender] = state.subject.choices.gender ?? []
  return gender === 'female' || gender === 'male' ? gender : 'all'
}

export function PromptTool({ items }: { items: ItemView[] }) {
  useLocale()
  const catalogItems = useMemo(
    () => items.filter((item) => !item.deprecated),
    [items]
  )
  const resolveItem = useCallback(
    (category: Category, id: number) =>
      catalogItems.find((item) => item.category === category && item.id === id),
    [catalogItems]
  )
  const [config, setConfig] = useState<PromptConfig>(() => ({
    format: 'text',
    lang: getLocale() === 'zh' ? 'zh' : 'en',
    state: createDefaultState(),
  }))
  const { format, lang, state } = config
  const [loaded, setLoaded] = useState(false)
  const [picking, setPicking] = useState<Category>()
  const hairItem =
    state.hair.itemId === undefined
      ? undefined
      : resolveItem('hair', state.hair.itemId)

  const restoreConfig = useCallback(
    (saved: unknown) => setConfig(sanitizePromptConfig(saved, resolveItem)),
    [resolveItem]
  )

  // 服务端渲染默认状态，挂载后再读取本地保存的表单，避免水合不一致
  useEffect(() => {
    try {
      const draft = readPromptDraft(localStorage)
      if (draft) {
        restoreConfig(JSON.parse(draft))
      }
    } catch {
      // 存储内容损坏或不可读时使用默认表单
    }
    setLoaded(true)
  }, [restoreConfig])

  useEffect(() => {
    if (!loaded) {
      return
    }
    try {
      localStorage.setItem(PROMPT_DRAFT_KEY, JSON.stringify(config))
    } catch {
      // 隐私模式或配额不足时仅在本次会话内保留
    }
  }, [config, loaded])

  const output = useMemo(
    () => buildPrompt(state, { format, lang, resolveItem }),
    [format, lang, resolveItem, state]
  )

  const updateSection = useCallback(
    (key: SectionKey, patch: SectionPatch) =>
      setConfig((prev) => ({
        ...prev,
        state: {
          ...prev.state,
          [key]: {
            ...prev.state[key],
            ...(typeof patch === 'function' ? patch(prev.state[key]) : patch),
          },
        },
      })),
    []
  )
  const handleReset = useCallback(
    () => setConfig((prev) => ({ ...prev, state: createDefaultState() })),
    []
  )
  const handleLang = useCallback((value: string[]) => {
    const [next] = value
    if (next === 'zh' || next === 'en') {
      setConfig((prev) => ({ ...prev, lang: next }))
    }
  }, [])
  const handleFormat = useCallback((value: string[]) => {
    const [next] = value
    if (next === 'text' || next === 'json') {
      setConfig((prev) => ({ ...prev, format: next }))
    }
  }, [])
  const handleClosePicker = useCallback(() => setPicking(undefined), [])
  const handleSelect = useCallback(
    (item: ItemView) => {
      const section = SECTIONS.find(
        (candidate: PromptSection) => candidate.catalog === item.category
      )
      if (section) {
        updateSection(section.key, { itemId: item.id })
      }
      setPicking(undefined)
    },
    [updateSection]
  )
  const pickingSection = SECTIONS.find(
    (candidate: PromptSection) => candidate.catalog === picking
  )

  return (
    <>
      <SiteHeader />
      <main className='mx-auto max-w-[1600px] px-4 pt-6 pb-24 min-[680px]:pb-10 sm:px-6'>
        <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-semibold tracking-tight'>
              {m.prompt_tool_prompt_builder()}
            </h1>
            <p className='text-muted-foreground mt-1 text-sm'>
              {m.prompt_tool_jump_between_sections_using_the_contents_e()}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <PromptJsonImport
              disabled={!loaded}
              items={items}
              lang={lang}
              onImport={setConfig}
            />
            <PromptVersions
              config={config}
              disabled={!loaded}
              onRestore={restoreConfig}
            />
            <Button onClick={handleReset} variant='outline'>
              <RotateCcwIcon />
              {m.prompt_tool_reset()}
            </Button>
          </div>
        </div>
        <PromptWorkspace
          form={SECTIONS.map((section, index) => (
            <SectionCard
              catalogItems={catalogItems}
              index={index}
              key={section.key}
              lang={lang}
              onChange={updateSection}
              onPick={setPicking}
              section={section}
              state={state[section.key]}
            />
          ))}
          output={output}
        >
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <ToggleGroup
              aria-label={m.prompt_tool_output_language()}
              onValueChange={handleLang}
              size='sm'
              spacing={1}
              value={[lang]}
              variant='outline'
            >
              {LANG_OPTIONS.map((option) => (
                <ToggleGroupItem
                  className={SELECTED_CHIP}
                  key={option.value}
                  value={option.value}
                >
                  {fieldLabel(option.label)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ToggleGroup
              aria-label={m.prompt_tool_output_format()}
              onValueChange={handleFormat}
              size='sm'
              spacing={1}
              value={[format]}
              variant='outline'
            >
              {FORMAT_OPTIONS.map((option) => (
                <ToggleGroupItem
                  className={SELECTED_CHIP}
                  key={option.value}
                  value={option.value}
                >
                  {fieldLabel(option.label)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          {output ? (
            <pre className='bg-muted max-h-[60svh] min-h-16 overflow-auto rounded-2xl p-4 text-sm leading-relaxed break-words whitespace-pre-wrap min-[680px]:max-h-none'>
              {output}
            </pre>
          ) : (
            <p className='text-muted-foreground bg-muted rounded-2xl p-4 text-sm'>
              {m.prompt_tool_choose_options_or_fill_in_a_section_to_pre()}
            </p>
          )}
          <p className='text-muted-foreground text-xs'>
            {m.prompt_tool_presets_and_library_prompts_use_the_select()}
          </p>
          {output ? (
            <CopyButton
              label={m.prompt_tool_copy_prompt()}
              promptSource='prompt_tool'
              text={output}
              variant='default'
            />
          ) : null}
          {hairItem ? (
            <HairImageCopy item={hairItem} key={hairItem.id} />
          ) : null}
        </PromptWorkspace>
      </main>
      <SiteFooter />
      {pickingSection && picking ? (
        <CatalogPicker
          category={picking}
          defaultGender={genderFilter(state)}
          items={catalogItems.filter((item) => item.category === picking)}
          onClose={handleClosePicker}
          onSelect={handleSelect}
          selectedId={state[pickingSection.key].itemId}
        />
      ) : null}
    </>
  )
}
