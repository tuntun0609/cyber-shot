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
import type { GenderFilter } from '@/lib/catalog/search'
import type { Category, ItemView } from '@/lib/catalog/view'
import { CATEGORY_LABELS } from '@/lib/catalog/view'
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
  ChoiceField,
  Lang,
  PromptSection,
  SectionKey,
} from '@/lib/prompt/fields'
import { SECTIONS } from '@/lib/prompt/fields'
import { PROMPT_DRAFT_KEY } from '@/lib/prompt/versions'
import { CatalogPicker } from './catalog-picker'
import { HairImageCopy } from './hair-image-copy'
import { PromptJsonImport } from './prompt-json-import'
import { PromptVersions } from './prompt-versions'

type SectionPatch =
  | Partial<SectionState>
  | ((prev: SectionState) => Partial<SectionState>)

const LANG_OPTIONS: { label: string; value: Lang }[] = [
  { label: '中文', value: 'zh' },
  { label: 'English', value: 'en' },
]

const FORMAT_OPTIONS: { label: string; value: PromptFormat }[] = [
  { label: '文本', value: 'text' },
  { label: 'JSON', value: 'json' },
]

const SELECTED_CHIP =
  'aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary'

function filledCount(state: SectionState): number {
  const choices = Object.values(state.choices).reduce(
    (sum, ids) => sum + ids.length,
    0
  )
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
  field: ChoiceField
  onChange: (key: string, value: string[]) => void
  value: string[]
}) {
  const handleChange = useCallback(
    (next: string[]) => onChange(field.key, next),
    [field.key, onChange]
  )
  return (
    <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start'>
      <span className='text-muted-foreground pt-1 text-sm'>
        {field.label}
        {field.multiple ? <span className='text-xs'>（多选）</span> : null}
      </span>
      <ToggleGroup
        aria-label={field.label}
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
            {option.label}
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
      <span className='text-muted-foreground text-sm'>{label}素材</span>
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
            {item.name}
          </span>
          <Button onClick={handlePick} size='sm' variant='outline'>
            更换
          </Button>
          <Button
            aria-label={`移除${label}素材`}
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
            {hasItems ? `从${label}库选择` : '暂无素材'}
          </Button>
        </div>
      )}
    </div>
  )
}

function SectionCard({
  catalogItems,
  index,
  onChange,
  onPick,
  section,
  state,
}: {
  catalogItems: ItemView[]
  index: number
  onChange: (key: SectionKey, patch: SectionPatch) => void
  onPick: (category: Category) => void
  section: PromptSection
  state: SectionState
}) {
  const key = section.key as SectionKey
  const count = filledCount(state)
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
      <summary className='flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden'>
        <span className='text-muted-foreground w-5 text-sm tabular-nums'>
          {index + 1}
        </span>
        <h2 className='font-medium'>{section.label.zh}</h2>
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
              参考提示词
            </span>
            <div className='space-y-2'>
              <ToggleGroup
                aria-label='参考提示词'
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
                    title={prompt.text}
                    value={prompt.text}
                  >
                    {prompt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <p className='text-muted-foreground text-xs'>
                点击替换下方补充内容，填充后可继续编辑。
              </p>
            </div>
          </div>
        ) : null}
        <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start'>
          <span className='text-muted-foreground pt-2 text-sm'>补充</span>
          <Textarea
            aria-label={`${section.label.zh}补充`}
            className='min-h-10'
            id={`prompt-${key}-extra`}
            onChange={handleExtra}
            placeholder={section.extraPlaceholder}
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
    lang: 'zh',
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
      restoreConfig(
        JSON.parse(localStorage.getItem(PROMPT_DRAFT_KEY) ?? 'null')
      )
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
      <SiteHeader wide />
      <main className='mx-auto max-w-[1600px] px-4 pt-6 pb-24 sm:px-6 lg:pb-10'>
        <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-semibold tracking-tight'>
              提示词构建
            </h1>
            <p className='text-muted-foreground mt-1 text-sm'>
              按人物生图提示词的常见构成逐块填写，空着的块不会输出。表单只保存在本机浏览器。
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
              重置
            </Button>
          </div>
        </div>
        <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]'>
          <div className='space-y-3'>
            {SECTIONS.map((section, index) => (
              <SectionCard
                catalogItems={catalogItems}
                index={index}
                key={section.key}
                onChange={updateSection}
                onPick={setPicking}
                section={section}
                state={state[section.key]}
              />
            ))}
          </div>
          <aside
            aria-label='生成结果'
            className='bg-card ring-foreground/8 grid scroll-mt-20 gap-4 rounded-3xl p-5 ring-1 lg:sticky lg:top-20'
            id='prompt-result'
          >
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <ToggleGroup
                aria-label='输出语言'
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
                    {option.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <ToggleGroup
                aria-label='输出格式'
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
                    {option.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            {output ? (
              <pre className='bg-muted max-h-[60svh] overflow-auto rounded-2xl p-4 text-sm leading-relaxed break-words whitespace-pre-wrap'>
                {output}
              </pre>
            ) : (
              <p className='text-muted-foreground bg-muted rounded-2xl p-4 text-sm'>
                在左侧选择或填写内容后，这里会实时生成提示词。
              </p>
            )}
            <p className='text-muted-foreground text-xs'>
              预设选项与素材提示词会按所选语言输出；补充文本按原样输出，切换语言不会翻译。
            </p>
            {output ? (
              <CopyButton label='复制提示词' text={output} variant='default' />
            ) : null}
            {hairItem ? (
              <HairImageCopy item={hairItem} key={hairItem.id} />
            ) : null}
          </aside>
        </div>
      </main>
      <div className='bg-background/90 fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t p-3 backdrop-blur-md lg:hidden'>
        <a
          className='border-input inline-flex h-9 flex-1 items-center justify-center rounded-full border text-sm font-medium'
          href='#prompt-result'
        >
          查看结果
        </a>
        {output ? (
          <CopyButton
            className='flex-1'
            label='复制提示词'
            text={output}
            variant='default'
          />
        ) : null}
      </div>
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
