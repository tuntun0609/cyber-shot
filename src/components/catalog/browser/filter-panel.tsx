import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from 'lucide-react'
import { useCallback, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import type { FacetGroup } from '@/lib/catalog/browse/facets'
import type { CatalogTag } from '@/lib/catalog/translations'
import { translated } from '@/lib/catalog/translations'
import type { BrowseCategory } from '@/lib/catalog/view'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

function TagToggle({
  count,
  label,
  onTag,
  selected,
  value,
}: {
  count: number
  label: string
  onTag: (value: string, checked: boolean) => void
  selected: boolean
  value: string
}) {
  const handlePressedChange = useCallback(
    (pressed: boolean) => onTag(value, pressed),
    [onTag, value]
  )
  const disabled = count === 0 && !selected
  return (
    <Toggle
      aria-pressed={selected}
      className={cn(
        'h-auto min-h-7 gap-1 rounded-full px-2.5 py-1 text-xs font-normal',
        selected &&
          'border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background',
        disabled && 'opacity-35'
      )}
      disabled={disabled}
      onPressedChange={handlePressedChange}
      pressed={selected}
      size='sm'
      variant='outline'
    >
      <span>{label}</span>
      <span
        className={cn(
          'text-muted-foreground text-[11px] tabular-nums',
          selected && 'text-background/70'
        )}
      >
        {count}
      </span>
    </Toggle>
  )
}

interface FilterControls {
  counts: ReadonlyMap<string, number>
  dictionary: ReadonlyMap<string, CatalogTag>
  idPrefix: string
  onTag: (value: string, checked: boolean) => void
  tags: string[]
}

function FilterGroup({
  counts,
  dictionary,
  tags,
  group,
  idPrefix,
  onTag,
}: FilterControls & { group: FacetGroup }) {
  const [open, setOpen] = useState(!group.defaultCollapsed)
  const selectedCount = group.tags.filter((tag) => tags.includes(tag)).length
  const toggleOpen = useCallback(() => setOpen((value) => !value), [])
  const headingId = `${idPrefix}-group-${group.key}`

  return (
    <section className='border-b pb-3 last:border-b-0'>
      <button
        aria-controls={`${headingId}-content`}
        aria-expanded={open}
        className='flex min-h-8 w-full items-center gap-1 rounded-lg px-1 text-left text-[13px] font-semibold'
        id={headingId}
        onClick={toggleOpen}
        type='button'
      >
        {group.label}
        {selectedCount > 0 ? (
          <span className='text-primary text-xs font-normal'>
            {m.catalog_browser_selected()} {selectedCount}
          </span>
        ) : null}
        <ChevronDownIcon
          className={cn(
            'text-muted-foreground ml-auto size-4 transition-transform',
            !open && '-rotate-90'
          )}
        />
      </button>
      {open ? (
        <div
          className='flex flex-wrap gap-1.5 px-1 pt-1'
          id={`${headingId}-content`}
        >
          {group.tags.map((value) => (
            <TagToggle
              count={counts.get(value) ?? 0}
              key={value}
              label={translated(value, dictionary.get(value))}
              onTag={onTag}
              selected={tags.includes(value)}
              value={value}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export function FilterPanel({
  category,
  groups,
  ...controls
}: FilterControls & {
  category: BrowseCategory
  groups: FacetGroup[]
}) {
  return (
    <div className='grid gap-3'>
      {category === 'hair' ? (
        <p className='text-muted-foreground px-1 text-xs leading-relaxed'>
          {m.catalog_browser_within_a_group_any_tag_matches_across_grou()}
        </p>
      ) : null}
      {groups.map((group) => (
        <FilterGroup group={group} key={group.key} {...controls} />
      ))}
    </div>
  )
}

export function FilterSidebarControls({
  activeCount,
  onToggle,
  open,
  sidebarId,
}: {
  activeCount: number
  onToggle: () => void
  open: boolean
  sidebarId: string
}) {
  const label = open
    ? m.catalog_browser_hide_filters()
    : m.catalog_browser_show_filters()
  return (
    <>
      <div
        className={cn(
          'flex h-12 shrink-0 items-center gap-2 border-b px-3',
          !open && 'hidden'
        )}
      >
        <h2 className='text-sm font-medium'>{m.catalog_browser_filters()}</h2>
        {activeCount > 0 ? (
          <Badge className='tabular-nums' variant='secondary'>
            {activeCount}
          </Badge>
        ) : null}
      </div>
      <Button
        aria-controls={sidebarId}
        aria-expanded={open}
        aria-label={label}
        className={cn(
          'bg-background hover:bg-foreground hover:text-background absolute top-4 z-10 w-7 flex-col gap-2 px-0 shadow-sm [&_svg]:size-3.5',
          open
            ? '-right-3.5 h-11'
            : 'left-0 h-20 rounded-l-none rounded-r-lg border-l-0'
        )}
        onClick={onToggle}
        size='icon'
        title={label}
        variant='outline'
      >
        {open ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        {open ? null : (
          <span className='text-xs [writing-mode:vertical-rl]'>
            {m.catalog_browser_filters()}
          </span>
        )}
      </Button>
    </>
  )
}
