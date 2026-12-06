import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ImageIcon,
} from 'lucide-react'
import { Fragment, useCallback } from 'react'
import { CopyButton } from '@/components/catalog/copy-button'
import { ItemImage } from '@/components/catalog/item-image'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useLocale } from '@/lib/i18n/use-locale'
import type {
  LensColumn,
  LensDimension,
  LensOption,
} from '@/lib/lens/dimensions'
import {
  findDimension,
  findOption,
  imageKey,
  LENS_DIMENSIONS,
} from '@/lib/lens/dimensions'
import type { LensImages } from '@/lib/lens/lens.functions'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

type Slot = 'a' | 'b'
type LensMode = 'compare' | 'single'

export interface LensSearch {
  a?: string
  b?: string
  d?: string
  // 默认单图，只有双图对比时写入 URL
  m?: 'compare'
}

const PREVIEW_RATIO = 3 / 4
const LEVEL_STEPS = [1, 2, 3, 4, 5] as const
const SLOT_LABELS: Record<Slot, string> = { a: 'A', b: 'B' }
const MODE_OPTIONS: { label: string; value: LensMode }[] = [
  {
    get label() {
      return m.color_tool_single()
    },
    value: 'single',
  },
  {
    get label() {
      return m.lens_tool_side_by_side_comparison()
    },
    value: 'compare',
  },
]
const SELECTED_CHIP =
  'aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:border-primary'

function SlotMark({ className, slot }: { className?: string; slot: Slot }) {
  return (
    <span
      className={cn(
        'grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] font-semibold',
        slot === 'a'
          ? 'bg-primary text-primary-foreground'
          : 'bg-foreground/15 text-foreground',
        className
      )}
    >
      {SLOT_LABELS[slot]}
    </span>
  )
}

function Level({ value }: { value: number }) {
  return (
    <span
      aria-label={`${value} / 5`}
      className='inline-flex items-center gap-0.5'
      role='img'
    >
      {LEVEL_STEPS.map((step) => (
        <span
          className={cn(
            'h-2 w-2.5 rounded-full',
            step <= value ? 'bg-foreground' : 'bg-foreground/12'
          )}
          key={step}
        />
      ))}
    </span>
  )
}

function SpecValue({
  column,
  option,
}: {
  column: LensColumn
  option: LensOption
}) {
  const value = option.specs[column.key]
  if (column.type === 'level' && typeof value === 'number') {
    return <Level value={value} />
  }
  return <span className='tabular-nums'>{value ?? '—'}</span>
}

function LensPrompts({ option }: { option: LensOption }) {
  const prompts = [
    { label: '中文', lang: 'zh-CN', text: option.promptZh },
    { label: m.lens_tool_english(), lang: 'en', text: option.promptEn },
  ]
  return (
    <div className='grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-2'>
      {prompts.map(({ label, lang, text }) => (
        <div
          className='bg-muted/60 grid min-w-0 content-start gap-1.5 rounded-2xl px-3 py-2'
          key={`${option.id}:${lang}`}
        >
          <div className='flex flex-wrap items-center justify-between gap-1'>
            <h3 className='text-muted-foreground text-xs font-medium'>
              {label}
              {m.case_gallery_prompt()}
            </h3>
            <CopyButton
              label={m.item_detail_copy({ v0: String(label) })}
              promptSource='lens_tool'
              size='xs'
              text={text}
            />
          </div>
          <p className='text-sm leading-relaxed break-words' lang={lang}>
            {text}
          </p>
        </div>
      ))}
    </div>
  )
}

function ComparePanel({
  dimension,
  onSelect,
  option,
  single = false,
  slot,
  src,
}: {
  dimension: LensDimension
  onSelect: (slot: Slot, id: string) => void
  option: LensOption
  single?: boolean
  slot: Slot
  src?: string
}) {
  const index = dimension.options.findIndex((item) => item.id === option.id)
  const step = useCallback(
    (delta: number) => {
      const next = dimension.options[index + delta]
      if (next) {
        onSelect(slot, next.id)
      }
    },
    [dimension.options, index, onSelect, slot]
  )
  const handlePrev = useCallback(() => step(-1), [step])
  const handleNext = useCallback(() => step(1), [step])
  const alt = m.lens_tool_preview({
    v0: String(dimension.label),
    v1: String(option.label),
  })
  const prefix = single ? '' : `${SLOT_LABELS[slot]} `

  return (
    <figure className='bg-card ring-foreground/8 dark:ring-foreground/10 flex min-w-0 flex-col overflow-hidden rounded-3xl ring-1'>
      <div className='flex items-center gap-2 border-b py-1.5 pr-1.5 pl-3'>
        {single ? null : <SlotMark slot={slot} />}
        <span className='truncate font-medium tabular-nums'>
          {option.label}
        </span>
        <span className='text-muted-foreground ml-auto hidden text-xs tabular-nums sm:inline'>
          {index + 1} / {dimension.options.length}
        </span>
        <span className='ml-auto flex sm:ml-0'>
          <Button
            aria-label={m.lens_tool_previous_value({ v0: String(prefix) })}
            disabled={index <= 0}
            onClick={handlePrev}
            size='icon-sm'
            variant='ghost'
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            aria-label={m.lens_tool_next_value({ v0: String(prefix) })}
            disabled={index >= dimension.options.length - 1}
            onClick={handleNext}
            size='icon-sm'
            variant='ghost'
          >
            <ChevronRightIcon />
          </Button>
        </span>
      </div>
      <div className='bg-muted relative aspect-3/4'>
        {src ? (
          <ItemImage
            alt={alt}
            aspectRatio={PREVIEW_RATIO}
            priority
            sizes={
              single
                ? '(min-width: 1024px) 26rem, 100vw'
                : '(min-width: 1024px) 30vw, 50vw'
            }
            src={src}
          />
        ) : (
          <div className='text-muted-foreground absolute inset-0 grid place-content-center justify-items-center gap-1.5 p-3 text-center'>
            <ImageIcon className='size-5' />
            <span className='text-foreground text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl'>
              {option.label}
            </span>
            <span className='text-xs'>{m.lens_tool_preview_coming_soon()}</span>
          </div>
        )}
      </div>
      {single ? null : (
        <figcaption className='grid grid-cols-1 gap-2 border-t p-3'>
          <p className='line-clamp-2 min-h-10 text-sm'>{option.summary}</p>
          <LensPrompts option={option} />
        </figcaption>
      )}
    </figure>
  )
}

function OptionDetail({
  dimension,
  option,
}: {
  dimension: LensDimension
  option: LensOption
}) {
  return (
    <div className='grid gap-4'>
      <div>
        <p className='text-muted-foreground text-xs'>{dimension.label}</p>
        <h2 className='text-2xl font-semibold tracking-tight tabular-nums'>
          {option.label}
        </h2>
        <p className='mt-1.5'>{option.summary}</p>
        <ul
          aria-label={m.lens_tool_image_characteristics()}
          className='mt-2.5 flex flex-wrap gap-1.5'
        >
          {option.traits.map((trait) => (
            <li key={trait}>
              <Badge variant='outline'>{trait}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <dl className='grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]'>
        {dimension.columns.map((column) => (
          <div
            className='bg-muted/60 grid content-start gap-1 rounded-2xl p-3'
            key={column.key}
          >
            <dt className='text-muted-foreground text-xs'>{column.label}</dt>
            <dd className='font-medium'>
              <SpecValue column={column} option={option} />
            </dd>
          </div>
        ))}
      </dl>
      <LensPrompts option={option} />
    </div>
  )
}

function InfoBlocks({
  dimension,
  wide = false,
}: {
  dimension: LensDimension
  wide?: boolean
}) {
  return (
    <div className={cn('grid gap-4', wide && 'sm:grid-cols-2')}>
      <div className='grid content-start gap-2'>
        <h3 className='text-muted-foreground text-xs font-medium'>
          {m.lens_tool_fixed_conditions()}
        </h3>
        <ul className='flex flex-wrap gap-1.5'>
          {dimension.baseline.map((item) => (
            <li key={item}>
              <Badge variant='secondary'>{item}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <div className='grid content-start gap-2'>
        <h3 className='text-muted-foreground text-xs font-medium'>
          {m.lens_tool_prompt_tips()}
        </h3>
        <ol className='grid gap-2'>
          {dimension.tips.map((tip, index) => (
            <li className='flex gap-2' key={tip}>
              <span className='text-muted-foreground w-3 shrink-0 tabular-nums'>
                {index + 1}
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ol>
      </div>
      <div
        className={cn('grid content-start gap-1.5', wide && 'sm:col-span-2')}
      >
        <h3 className='text-muted-foreground text-xs font-medium'>
          {m.lens_tool_about()}
          {dimension.label}
        </h3>
        <p className='text-muted-foreground'>{dimension.description}</p>
      </div>
    </div>
  )
}

function DiffCard({
  a,
  b,
  dimension,
}: {
  a: LensOption
  b: LensOption
  dimension: LensDimension
}) {
  return (
    <div className='grid gap-2'>
      <h2 className='font-medium'>{m.lens_tool_a_b_comparison()}</h2>
      <dl className='grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-2.5'>
        <span />
        <SlotMark className='justify-self-start' slot='a' />
        <SlotMark className='justify-self-start' slot='b' />
        <dt className='text-muted-foreground'>{m.lens_tool_value()}</dt>
        <dd className='font-medium tabular-nums'>{a.label}</dd>
        <dd className='font-medium tabular-nums'>{b.label}</dd>
        {dimension.columns.map((column) => (
          <Fragment key={column.key}>
            <dt className='text-muted-foreground'>{column.label}</dt>
            <dd>
              <SpecValue column={column} option={a} />
            </dd>
            <dd>
              <SpecValue column={column} option={b} />
            </dd>
          </Fragment>
        ))}
      </dl>
    </div>
  )
}

function SlotButton({
  active,
  onSelect,
  option,
  single,
  slot,
}: {
  active: boolean
  onSelect: (slot: Slot, id: string) => void
  option: LensOption
  single: boolean
  slot: Slot
}) {
  const handleClick = useCallback(
    () => onSelect(slot, option.id),
    [onSelect, option.id, slot]
  )
  return (
    <button
      aria-label={
        single
          ? m.lens_tool_view({ v0: String(option.label) })
          : m.lens_tool_set_to({
              v0: String(option.label),
              v1: String(SLOT_LABELS[slot]),
            })
      }
      aria-pressed={active}
      className={cn(
        'grid size-6 place-items-center rounded-full border text-[0.6875rem] font-semibold transition-colors',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'text-muted-foreground can-hover:hover:bg-muted can-hover:hover:text-foreground border-foreground/12'
      )}
      onClick={handleClick}
      type='button'
    >
      {single
        ? active && <CheckIcon className='size-3.5' />
        : SLOT_LABELS[slot]}
    </button>
  )
}

function SpecTable({
  a,
  b,
  dimension,
  onSelect,
  single,
}: {
  a: LensOption
  b: LensOption
  dimension: LensDimension
  onSelect: (slot: Slot, id: string) => void
  single: boolean
}) {
  const slots: readonly Slot[] = single ? ['a'] : ['a', 'b']
  return (
    <section
      aria-labelledby='lens-spec-title'
      className='bg-card ring-foreground/8 dark:ring-foreground/10 overflow-hidden rounded-3xl ring-1'
    >
      <div className='flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3'>
        <h2 className='font-medium' id='lens-spec-title'>
          {dimension.label}
          {m.lens_tool_parameter_table()}
        </h2>
        <p className='text-muted-foreground text-xs'>
          {single
            ? m.lens_tool_select_a_value_on_the_left()
            : m.lens_tool_click_a_or_b_to_assign_a_comparison_slot()}
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow className='hover:bg-transparent'>
            <TableHead className={cn('pl-4', single ? 'w-14' : 'w-20')}>
              {single ? m.lens_tool_view_209() : m.lens_tool_compare()}
            </TableHead>
            <TableHead>{m.lens_tool_value()}</TableHead>
            {dimension.columns.map((column) => (
              <TableHead key={column.key}>{column.label}</TableHead>
            ))}
            <TableHead className='pr-4'>
              {m.lens_tool_image_characteristics()}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dimension.options.map((option) => {
            const active: Record<Slot, boolean> = {
              a: option.id === a.id,
              b: !single && option.id === b.id,
            }
            return (
              <TableRow
                className={cn((active.a || active.b) && 'bg-muted/50')}
                key={option.id}
              >
                <TableCell className='pl-4'>
                  <span className='flex gap-1'>
                    {slots.map((slot) => (
                      <SlotButton
                        active={active[slot]}
                        key={slot}
                        onSelect={onSelect}
                        option={option}
                        single={single}
                        slot={slot}
                      />
                    ))}
                  </span>
                </TableCell>
                <TableCell className='font-medium tabular-nums'>
                  {option.label}
                </TableCell>
                {dimension.columns.map((column) => (
                  <TableCell key={column.key}>
                    <SpecValue column={column} option={option} />
                  </TableCell>
                ))}
                <TableCell className='text-muted-foreground pr-4'>
                  {option.traits.join(' · ')}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {dimension.note ? (
        <p className='text-muted-foreground border-t px-4 py-2.5 text-xs'>
          {dimension.note}
        </p>
      ) : null}
    </section>
  )
}

export function LensTool({
  images,
  onChange,
  search,
}: {
  images: LensImages
  onChange: (search: LensSearch) => void
  search: LensSearch
}) {
  useLocale()
  const dimension = findDimension(search.d)
  const a = findOption(dimension, search.a)
  const b = findOption(dimension, search.b, dimension.compareId)
  const mode: LensMode = search.m === 'compare' ? 'compare' : 'single'
  const single = mode === 'single'
  const modeParam = single ? undefined : 'compare'

  const handleDimension = useCallback(
    (value: string[]) => {
      const [next] = value
      if (next) {
        onChange({ d: next, m: modeParam })
      }
    },
    [modeParam, onChange]
  )
  const handleMode = useCallback(
    (value: string[]) => {
      const [next] = value
      if (next) {
        onChange({
          a: search.a,
          b: search.b,
          d: search.d,
          m: next === 'compare' ? 'compare' : undefined,
        })
      }
    },
    [onChange, search.a, search.b, search.d]
  )
  const handleSelect = useCallback(
    (slot: Slot, id: string) =>
      onChange({
        a: a.id,
        b: single ? search.b : b.id,
        d: dimension.key,
        m: modeParam,
        [slot]: id,
      }),
    [a.id, b.id, dimension.key, modeParam, onChange, search.b, single]
  )

  return (
    <>
      <SiteHeader wide />
      <main className='mx-auto max-w-7xl px-4 pt-5 pb-12 sm:px-6'>
        <div className='mb-5 flex flex-wrap items-end justify-between gap-3 border-b pb-4'>
          <div>
            <h1 className='text-2xl font-semibold tracking-tight'>
              {m.lens_tool_lens_comparison()}
            </h1>
            <p className='text-muted-foreground mt-1 text-sm'>
              {m.lens_tool_change_one_parameter_at_a_time_to_see_its_()}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <ToggleGroup
              aria-label={m.lens_tool_parameter()}
              onValueChange={handleDimension}
              spacing={1}
              value={[dimension.key]}
              variant='outline'
            >
              {LENS_DIMENSIONS.map((item) => (
                <ToggleGroupItem
                  className={SELECTED_CHIP}
                  key={item.key}
                  value={item.key}
                >
                  {item.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <span aria-hidden className='bg-border mx-1 h-5 w-px' />
            <ToggleGroup
              aria-label={m.lens_tool_view_214()}
              onValueChange={handleMode}
              spacing={1}
              value={[mode]}
              variant='outline'
            >
              {MODE_OPTIONS.map((item) => (
                <ToggleGroupItem
                  className={SELECTED_CHIP}
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>

        {single ? (
          <div className='grid items-start gap-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]'>
            <ComparePanel
              dimension={dimension}
              onSelect={handleSelect}
              option={a}
              single
              slot='a'
              src={images[imageKey(dimension.key, a.id)]}
            />
            <section className='bg-card ring-foreground/8 dark:ring-foreground/10 grid gap-5 rounded-3xl p-5 text-sm ring-1'>
              <OptionDetail dimension={dimension} option={a} />
              <div className='border-t pt-5'>
                <InfoBlocks dimension={dimension} wide />
              </div>
            </section>
          </div>
        ) : (
          <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
            <section
              aria-label={m.lens_tool_comparison_view()}
              className='grid grid-cols-2 gap-3'
            >
              <ComparePanel
                dimension={dimension}
                onSelect={handleSelect}
                option={a}
                slot='a'
                src={images[imageKey(dimension.key, a.id)]}
              />
              <ComparePanel
                dimension={dimension}
                onSelect={handleSelect}
                option={b}
                slot='b'
                src={images[imageKey(dimension.key, b.id)]}
              />
            </section>
            <aside className='bg-card ring-foreground/8 dark:ring-foreground/10 grid gap-4 rounded-3xl p-4 text-sm ring-1 lg:sticky lg:top-20'>
              <DiffCard a={a} b={b} dimension={dimension} />
              <div className='border-t pt-4'>
                <InfoBlocks dimension={dimension} />
              </div>
            </aside>
          </div>
        )}

        <div className='mt-4'>
          <SpecTable
            a={a}
            b={b}
            dimension={dimension}
            onSelect={handleSelect}
            single={single}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
