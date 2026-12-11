import { ChevronDownIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { HairLength } from '@/lib/catalog/browse/hair-facets'
import { HAIR_LENGTHS } from '@/lib/catalog/browse/hair-facets'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { HairLengthIcon } from './hair-length-icon'

function LengthButton({
  count,
  label,
  onTag,
  selected,
  tag,
}: {
  count: number
  label: string
  onTag: (value: string, checked: boolean) => void
  selected: boolean
  tag: HairLength['tag']
}) {
  const disabled = count === 0 && !selected
  const handleClick = useCallback(
    () => onTag(tag, !selected),
    [onTag, selected, tag]
  )
  return (
    <button
      aria-pressed={selected}
      className={cn(
        'border-input bg-background flex min-w-0 items-center gap-2 rounded-xl border px-2 py-2 text-xs transition-colors',
        selected
          ? 'border-primary bg-primary/10 text-primary'
          : 'can-hover:hover:bg-muted',
        disabled && 'opacity-40'
      )}
      disabled={disabled}
      onClick={handleClick}
      type='button'
    >
      <HairLengthIcon tag={tag} />
      <span className='flex min-w-0 flex-col items-start gap-0.5'>
        <span className='text-left font-medium'>{label}</span>
        <span className='text-muted-foreground text-[11px] leading-none tabular-nums'>
          {count}
        </span>
      </span>
    </button>
  )
}

export function LengthFilter({
  counts,
  onClear,
  onTag,
  tags,
}: {
  counts: ReadonlyMap<string, number>
  onClear: () => void
  onTag: (value: string, checked: boolean) => void
  tags: string[]
}) {
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const selected = HAIR_LENGTHS.filter(({ tag }) => tags.includes(tag))
  let summary: string = m.catalog_browser_all()
  if (selected.length === 1) {
    summary = selected[0].label({}, { locale })
  } else if (selected.length > 1) {
    summary = `${m.catalog_browser_selected()} ${selected.length}`
  }

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            className='max-w-44'
            variant={selected.length > 0 ? 'secondary' : 'outline'}
          />
        }
      >
        <span className='truncate'>
          {m.catalog_browser_hair_length()} · {summary}
        </span>
        <ChevronDownIcon className='size-3.5 shrink-0' />
      </PopoverTrigger>
      <PopoverContent
        align='end'
        aria-label={m.catalog_browser_hair_length()}
        className='w-88 max-w-[calc(100vw-2rem)] space-y-3'
      >
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-sm font-semibold'>
            {m.catalog_browser_hair_length()}
          </h2>
          <Button
            aria-pressed={selected.length === 0}
            onClick={onClear}
            size='xs'
            variant={selected.length === 0 ? 'secondary' : 'ghost'}
          >
            {m.catalog_browser_all()}
          </Button>
        </div>
        <div className='grid grid-cols-3 gap-1.5'>
          {HAIR_LENGTHS.map((length) => (
            <LengthButton
              count={counts.get(length.tag) ?? 0}
              key={length.tag}
              label={length.label({}, { locale })}
              onTag={onTag}
              selected={tags.includes(length.tag)}
              tag={length.tag}
            />
          ))}
        </div>
        <div className='flex justify-end'>
          <Button onClick={close} size='sm'>
            {m.catalog_browser_done()}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
