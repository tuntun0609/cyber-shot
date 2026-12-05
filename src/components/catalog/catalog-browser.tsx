import {
  Link,
  useNavigate,
  useRouterState,
  useSearch,
} from '@tanstack/react-router'
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  SearchIcon,
  SearchXIcon,
  SlidersHorizontalIcon,
  XIcon,
} from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { SiteHeader } from '@/components/site/site-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { SearchInput } from '@/components/ui/search-input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  HAIR_BUCKETS,
  HAIR_LENGTHS,
  HAIR_TAG_GROUPS,
  hairBucketOf,
  hairGroupOf,
} from '@/lib/catalog/hair-facets'
import { itemLinkOptions } from '@/lib/catalog/item-link'
import type {
  CatalogSearch,
  CatalogView,
  Filters,
  GenderFilter,
} from '@/lib/catalog/search'
import {
  DEFAULT_FILTERS,
  isGenderFilter,
  matchesQueryWords,
  matchesTagGroups,
  readFilters,
  writeFilters,
} from '@/lib/catalog/search'
import type { CatalogTag } from '@/lib/catalog/translations'
import {
  contentLanguage,
  itemName,
  searchAliases,
  translated,
} from '@/lib/catalog/translations'
import type {
  BrowseCategory,
  BrowseItemView,
  ItemView,
} from '@/lib/catalog/view'
import {
  CATEGORY_LABELS,
  COPY_PROMPT_LABELS,
  GENDER_LABELS,
  itemCardTagLine,
  itemImageAlt,
  itemPrompts,
} from '@/lib/catalog/view'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import { CopyButton } from './copy-button'
import { HairLengthIcon } from './hair-length-icon'
import { ItemImage } from './item-image'

const CATEGORY_PATHS = {
  hair: '/hair',
  pose: '/pose',
} as const satisfies Record<BrowseCategory, string>

const BROWSER_TITLES: Record<BrowseCategory, string> = {
  get hair() {
    return m.blog_tools_hair_library()
  },
  get pose() {
    return m.blog_tools_pose_library()
  },
}

const VIEW_LABELS: Record<CatalogView, string> = {
  get flat() {
    return m.catalog_browser_grid()
  },
  get grouped() {
    return m.catalog_browser_group_by_length()
  },
}

const MODAL_PATH_PATTERN = /^\/catalog-modal\/[^/]+\/\d+\/?$/u

interface ActiveCondition {
  key: string
  label: string
  remove: () => void
}

interface FacetGroup {
  defaultCollapsed?: boolean
  key: string
  label: string
  tags: readonly string[]
}

function matchesGender(item: ItemView, gender: GenderFilter) {
  return gender === 'all' || item.gender === 'any' || item.gender === gender
}

function matchesQuery(item: ItemView, query: string) {
  return matchesQueryWords(query, [
    String(item.id),
    ...searchAliases(item),
    item.promptZh,
    item.promptEn,
    item.promptJa ?? '',
    ...item.tags,
  ])
}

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

function FilterGroup({
  counts,
  dictionary,
  filters,
  group,
  idPrefix,
  onTag,
}: {
  counts: Record<string, number>
  dictionary: Map<string, CatalogTag>
  filters: Filters
  group: FacetGroup
  idPrefix: string
  onTag: (value: string, checked: boolean) => void
}) {
  const [open, setOpen] = useState(!group.defaultCollapsed)
  const selectedCount = group.tags.filter((tag) =>
    filters.tags.includes(tag)
  ).length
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
              count={counts[value] ?? 0}
              key={value}
              label={translated(value, dictionary.get(value))}
              onTag={onTag}
              selected={filters.tags.includes(value)}
              value={value}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

function FilterPanel({
  category,
  dictionary,
  facetCounts,
  filters,
  groups,
  idPrefix,
  onTag,
}: {
  category: BrowseCategory
  dictionary: Map<string, CatalogTag>
  facetCounts: Record<string, Record<string, number>>
  filters: Filters
  groups: FacetGroup[]
  idPrefix: string
  onTag: (value: string, checked: boolean) => void
}) {
  return (
    <div className='grid gap-3'>
      {category === 'hair' ? (
        <p className='text-muted-foreground px-1 text-xs leading-relaxed'>
          {m.catalog_browser_within_a_group_any_tag_matches_across_grou()}
        </p>
      ) : null}
      {groups.map((group) => (
        <FilterGroup
          counts={facetCounts[group.key] ?? {}}
          dictionary={dictionary}
          filters={filters}
          group={group}
          idPrefix={idPrefix}
          key={group.key}
          onTag={onTag}
        />
      ))}
    </div>
  )
}

function ActiveFilter({
  label,
  onRemove,
}: {
  label: string
  onRemove: () => void
}) {
  return (
    <Badge className='h-7 gap-1 pr-1 pl-2.5 text-xs' variant='outline'>
      {label}
      <Button
        aria-label={m.catalog_browser_remove({ v0: String(label) })}
        className='rounded-full'
        onClick={onRemove}
        size='icon-xs'
        variant='ghost'
      >
        <XIcon />
      </Button>
    </Badge>
  )
}

function ItemCard({
  item,
  search,
}: {
  item: BrowseItemView
  search: CatalogSearch
}) {
  const detailLink = itemLinkOptions(item, search)
  const previewAspectRatio =
    item.category === 'pose' ? (item.thumbAspectRatio ?? 3 / 4) : 4 / 5
  const thumbAspectRatio = item.thumbAspectRatio ?? previewAspectRatio
  const keyLine = itemCardTagLine(item)
  const locale = getLocale()
  const { options, selected } = itemPrompts(item, locale)
  const copyOptions = [
    selected,
    ...options.filter((option) => option.locale !== selected.locale),
  ]

  return (
    <li className='min-w-0'>
      <Card className='group can-hover:hover:ring-foreground/20 can-hover:hover:-translate-y-0.5 relative h-full gap-0 py-0 transition duration-200'>
        <div className='relative shrink-0'>
          <Link
            className='bg-muted relative block overflow-hidden'
            style={{ aspectRatio: previewAspectRatio }}
            {...detailLink}
          >
            <div
              aria-hidden='true'
              className='absolute inset-0'
              style={{
                transform: `scale(${Math.max(1, previewAspectRatio / thumbAspectRatio) * 1.1})`,
              }}
            >
              <ItemImage
                alt=''
                aspectRatio={thumbAspectRatio}
                className='object-cover opacity-70 blur-2xl'
                sizes='64px'
                src={item.thumbSrc}
              />
            </div>
            {/* 有效画面完整居中显示，同图模糊铺底填满剩余空间。 */}
            <div className='absolute inset-0 flex items-center justify-center'>
              <div
                className='relative shrink-0'
                style={{
                  height: `${Math.min(1, previewAspectRatio / thumbAspectRatio) * 100}%`,
                  width: `${Math.min(1, thumbAspectRatio / previewAspectRatio) * 100}%`,
                }}
              >
                <ItemImage
                  alt={itemImageAlt(item)}
                  aspectRatio={thumbAspectRatio}
                  className='object-cover'
                  sizes='(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 28vw, (min-width: 640px) 33vw, 50vw'
                  src={item.thumbSrc}
                />
              </div>
            </div>
          </Link>
          {item.category !== 'hair' && item.gender === 'male' ? (
            <Badge
              className='absolute top-2 left-2 rounded-md bg-white/90 px-1.5 text-[11px] text-black shadow-sm'
              variant='secondary'
            >
              {m.catalog_browser_men()}
            </Badge>
          ) : null}
          <CopyButton
            className='can-hover:hidden absolute top-2 right-2 shadow-sm'
            label={COPY_PROMPT_LABELS[selected.locale]()}
            size='sm'
            text={selected.text}
            variant='secondary'
          />
          <div className='can-hover:flex can-hover:group-hover:pointer-events-auto can-hover:group-hover:opacity-100 can-hover:focus-within:pointer-events-auto can-hover:focus-within:opacity-100 pointer-events-none absolute inset-x-0 bottom-0 hidden flex-wrap gap-2 bg-linear-to-t from-black/55 to-transparent p-2 pt-8 opacity-0 transition-opacity'>
            {copyOptions.map((option) => (
              <CopyButton
                className='flex-1 border-0 bg-white/95 text-black shadow-none hover:bg-white'
                key={option.locale}
                label={COPY_PROMPT_LABELS[option.locale]()}
                size='xs'
                text={option.text}
                variant='secondary'
              />
            ))}
          </div>
        </div>
        <div className='flex flex-1 flex-col gap-1 p-3'>
          <Link
            className='can-hover:hover:text-primary min-w-0 truncate text-sm font-medium transition-colors'
            lang={contentLanguage(item.names)}
            title={
              locale !== 'zh' && contentLanguage(item.names) === 'zh-CN'
                ? m.original()
                : undefined
            }
            {...detailLink}
          >
            {itemName(item)}
          </Link>
          {selected.locale !== locale && (
            <p className='text-muted-foreground text-xs'>
              {m.catalog_prompt_japanese_unavailable()}
            </p>
          )}
          <div className='text-muted-foreground flex items-center justify-between gap-2 text-xs'>
            <p className='min-w-0 truncate'>{keyLine || ' '}</p>
            <span className='inline-flex shrink-0 items-center gap-1 tabular-nums'>
              <HeartIcon aria-hidden className='size-3' />
              {item.likeCount}
              <span className='sr-only'>{m.catalog_browser_likes()}</span>
            </span>
          </div>
        </div>
      </Card>
    </li>
  )
}

function ItemsGrid({
  items,
  search,
}: {
  items: BrowseItemView[]
  search: CatalogSearch
}) {
  return (
    <ul className='grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
      {items.map((item) => (
        <ItemCard item={item} key={item.id} search={search} />
      ))}
    </ul>
  )
}

function LengthButton({
  count,
  height,
  label,
  onTag,
  selected,
  tag,
}: {
  count: number
  height: number
  label: string
  onTag: (value: string, checked: boolean) => void
  selected: boolean
  tag: string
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
      <HairLengthIcon height={height} tag={tag} />
      <span className='flex min-w-0 flex-col items-start gap-0.5'>
        <span className='text-left font-medium'>{label}</span>
        <span className='text-muted-foreground text-[11px] leading-none tabular-nums'>
          {count}
        </span>
      </span>
    </button>
  )
}

function LengthFilter({
  counts,
  dictionary,
  onClear,
  onTag,
  tags,
}: {
  counts: Record<string, number>
  dictionary: Map<string, CatalogTag>
  onClear: () => void
  onTag: (value: string, checked: boolean) => void
  tags: string[]
}) {
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const selected = HAIR_LENGTHS.filter(({ tag }) => tags.includes(tag))
  const labelFor = ({ label, tag }: (typeof HAIR_LENGTHS)[number]) =>
    locale === 'zh' ? label : translated(tag, dictionary.get(tag), locale)
  let summary: string = m.catalog_browser_all()
  if (selected.length === 1) {
    summary = labelFor(selected[0])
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
              count={counts[length.tag] ?? 0}
              height={length.height}
              key={length.tag}
              label={labelFor(length)}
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

function ResultsContent({
  activeConditions,
  clearAll,
  groupedSections,
  hasFilters,
  search,
  visible,
}: {
  activeConditions: ActiveCondition[]
  clearAll: () => void
  groupedSections: { items: BrowseItemView[]; key: string; label: string }[]
  hasFilters: boolean
  search: CatalogSearch
  visible: BrowseItemView[]
}) {
  if (visible.length === 0) {
    return (
      <div className='grid place-items-center gap-3 rounded-2xl border border-dashed px-6 py-20 text-center'>
        <SearchXIcon className='text-muted-foreground size-8' />
        <p className='font-medium'>
          {m.catalog_browser_no_matching_resources()}
        </p>
        <p className='text-muted-foreground max-w-sm text-sm'>
          {hasFilters
            ? m.catalog_browser_try_a_broader_search_or_remove_a_gender_or()
            : m.catalog_browser_no_resources_in_this_category_yet()}
        </p>
        {activeConditions.length > 0 ? (
          <div className='flex flex-wrap items-center justify-center gap-2'>
            <span className='text-muted-foreground text-xs'>
              {m.catalog_browser_try_removing()}
            </span>
            {activeConditions.slice(-2).map((condition) => (
              <ActiveFilter
                key={condition.key}
                label={condition.label}
                onRemove={condition.remove}
              />
            ))}
          </div>
        ) : null}
        {hasFilters ? (
          <Button className='mt-2' onClick={clearAll} size='lg'>
            {m.catalog_browser_clear_filters()}
          </Button>
        ) : null}
      </div>
    )
  }

  if (groupedSections.length > 0) {
    return (
      <div className='grid gap-5'>
        {groupedSections.map((section) => (
          <section className='grid gap-2.5' key={section.key}>
            <h2 className='flex items-baseline gap-2 text-sm font-semibold'>
              {section.label}
              <span className='text-muted-foreground text-xs font-normal'>
                {section.items.length} {m.catalog_browser_items()}
              </span>
            </h2>
            <ItemsGrid items={section.items} search={search} />
          </section>
        ))}
      </div>
    )
  }

  return <ItemsGrid items={visible} search={search} />
}

function FilterSidebarControls({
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

export function CatalogBrowser({
  category,
  items,
}: {
  category: BrowseCategory
  items: BrowseItemView[]
}) {
  const search = useSearch({ from: '/_catalog' })
  const navigate = useNavigate()
  const locale = useLocale()
  const sidebarId = useId()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), [])
  const dictionary = useMemo(
    () =>
      new Map(
        items.flatMap((item) =>
          (item.tagEntries ?? []).map((tag) => [tag.zh, tag] as const)
        )
      ),
    [items]
  )
  const byId = useMemo(
    () =>
      new Map([...dictionary.values()].map((tag) => [`id:${tag.id}`, tag.zh])),
    [dictionary]
  )
  const decode = useCallback(
    (input: CatalogSearch) => {
      const state = readFilters(input)
      return { ...state, tags: state.tags.map((tag) => byId.get(tag) ?? tag) }
    },
    [byId]
  )
  const filters = decode(search)
  const { gender, query, tags, view } = filters
  const isHair = category === 'hair'

  const update = useCallback(
    (patch: (prev: Filters) => Filters) =>
      navigate({
        replace: true,
        resetScroll: false,
        search: (previous) => {
          const next = patch(decode(previous))
          return writeFilters({
            ...next,
            tags: next.tags.map((tag) => {
              const entry = dictionary.get(tag)
              return entry ? `id:${entry.id}` : tag
            }),
          })
        },
        to: CATEGORY_PATHS[category],
      }),
    [category, decode, dictionary, navigate]
  )

  const groupOf = useCallback(
    (tag: string) => (isHair ? hairGroupOf(tag) : tag),
    [isHair]
  )
  const clearLengths = useCallback(
    () =>
      update((prev) => ({
        ...prev,
        tags: prev.tags.filter((tag) => hairGroupOf(tag) !== 'length'),
      })),
    [update]
  )
  const live = useMemo(() => items.filter((item) => !item.deprecated), [items])
  const categoryLive = useMemo(
    () => live.filter((item) => item.category === category),
    [category, live]
  )
  const baseMatched = useMemo(
    () =>
      categoryLive.filter(
        (item) => matchesGender(item, gender) && matchesQuery(item, query)
      ),
    [categoryLive, gender, query]
  )
  const visible = useMemo(
    () =>
      baseMatched.filter((item) => matchesTagGroups(item.tags, tags, groupOf)),
    [baseMatched, groupOf, tags]
  )
  const categoryTags = useMemo(
    () => [...new Set(categoryLive.flatMap((item) => item.tags))],
    [categoryLive]
  )

  const filterGroups = useMemo<FacetGroup[]>(() => {
    if (!isHair) {
      return [
        {
          key: 'tags',
          label: m.catalog_browser_tags({}, { locale }),
          tags: categoryTags,
        },
      ]
    }
    const groups: FacetGroup[] = HAIR_TAG_GROUPS.filter(
      (group) => group.key !== 'length'
    )
      .map((group) => ({
        defaultCollapsed: group.key === 'style',
        key: group.key,
        label: group.label,
        tags: group.tags.filter((tag) => categoryTags.includes(tag)),
      }))
      .filter((group) => group.tags.length > 0)
    const otherTags = categoryTags.filter((tag) => hairGroupOf(tag) === 'other')
    if (otherTags.length > 0) {
      groups.push({
        key: 'other',
        label: m.catalog_browser_other({}, { locale }),
        tags: otherTags,
      })
    }
    return groups
  }, [categoryTags, isHair, locale])

  const countGroups = useMemo<FacetGroup[]>(() => {
    if (!isHair) {
      return filterGroups
    }
    return [
      {
        key: 'length',
        label: m.catalog_browser_length(),
        tags: HAIR_LENGTHS.map(({ tag }) => tag),
      },
      ...filterGroups,
    ]
  }, [filterGroups, isHair])

  const facetCounts = useMemo(() => {
    const result: Record<string, Record<string, number>> = {}
    for (const group of countGroups) {
      const outsideGroup = tags.filter((tag) => groupOf(tag) !== group.key)
      const groupItems = baseMatched.filter((item) =>
        matchesTagGroups(item.tags, outsideGroup, groupOf)
      )
      const counts: Record<string, number> = {}
      for (const tag of group.tags) {
        counts[tag] = 0
      }
      for (const item of groupItems) {
        for (const tag of item.tags) {
          if (tag in counts) {
            counts[tag] += 1
          }
        }
      }
      result[group.key] = counts
    }
    return result
  }, [baseMatched, countGroups, groupOf, tags])

  const groupedSections = useMemo(() => {
    if (!isHair || view === 'flat') {
      return []
    }
    const byBucket = new Map<string, BrowseItemView[]>(
      HAIR_BUCKETS.map((bucket) => [bucket.key, []])
    )
    for (const item of visible) {
      byBucket.get(hairBucketOf(item.tags))?.push(item)
    }
    return HAIR_BUCKETS.map((bucket) => ({
      ...bucket,
      items: byBucket.get(bucket.key) ?? [],
    })).filter((bucket) => bucket.items.length > 0)
  }, [isHair, view, visible])

  const displayItems = useMemo(
    () =>
      groupedSections.length > 0
        ? groupedSections.flatMap((section) => section.items)
        : visible,
    [groupedSections, visible]
  )

  const hasFilters = gender !== 'all' || tags.length > 0 || query !== ''
  const activeCount = tags.length + (gender === 'all' ? 0 : 1) + (query ? 1 : 0)

  const handleGender = useCallback(
    (value: GenderFilter) => update((prev) => ({ ...prev, gender: value })),
    [update]
  )
  const handleGenderSegment = useCallback(
    (next: unknown[]) => {
      const [first] = next
      if (typeof first === 'string' && isGenderFilter(first)) {
        handleGender(first)
      }
    },
    [handleGender]
  )
  const handleTag = useCallback(
    (value: string, checked: boolean) =>
      update((prev) => ({
        ...prev,
        tags: checked
          ? [...new Set([...prev.tags, value])]
          : prev.tags.filter((tag) => tag !== value),
      })),
    [update]
  )
  const handleQuery = useCallback(
    (text: string) => update((prev) => ({ ...prev, query: text })),
    [update]
  )
  const clearQuery = useCallback(() => handleQuery(''), [handleQuery])
  const clearGender = useCallback(
    () => update((prev) => ({ ...prev, gender: 'all' })),
    [update]
  )
  const clearAll = useCallback(
    () => update((prev) => ({ ...DEFAULT_FILTERS, view: prev.view })),
    [update]
  )
  const handleView = useCallback(
    (next: unknown[]) => {
      const [first] = next
      if (first === 'flat' || first === 'grouped') {
        update((prev) => ({ ...prev, view: first }))
      }
    },
    [update]
  )

  const activeConditions = useMemo(
    () => [
      ...(gender === 'all'
        ? []
        : [
            {
              key: 'gender',
              label: m.catalog_browser_gender({
                v0: String(GENDER_LABELS[gender]),
              }),
              remove: clearGender,
            },
          ]),
      ...tags.map((value) => ({
        key: `tag-${value}`,
        label: translated(value, dictionary.get(value), locale),
        remove: () => handleTag(value, false),
      })),
      ...(query
        ? [
            {
              key: 'query',
              label: m.catalog_browser_search({ v0: String(query) }),
              remove: clearQuery,
            },
          ]
        : []),
    ],
    [
      clearGender,
      clearQuery,
      dictionary,
      gender,
      handleTag,
      locale,
      query,
      tags,
    ]
  )

  const modalItemId = useRouterState({
    select: (state) => {
      const modalMatch = state.matches.find((match) =>
        match.routeId.includes('catalog-modal')
      )
      const params = modalMatch?.params as
        | { category?: string; id?: string }
        | undefined
      if (params?.category === category && params.id) {
        return Number(params.id)
      }
      if (!MODAL_PATH_PATTERN.test(state.location.pathname)) {
        return
      }
      const parts = state.location.pathname.split('/')
      return parts[2] === category ? Number(parts[3]) : undefined
    },
  })

  useEffect(() => {
    if (modalItemId === undefined) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
      ) {
        return
      }
      const { target } = event
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.closest('[role="dialog"] [role="dialog"]')))
      ) {
        return
      }
      const index = displayItems.findIndex((item) => item.id === modalItemId)
      const next = displayItems[index + (event.key === 'ArrowRight' ? 1 : -1)]
      if (!next) {
        return
      }
      event.preventDefault()
      navigate({
        ...itemLinkOptions(next, search),
        replace: true,
      })
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [displayItems, modalItemId, navigate, search])

  const panelProps = {
    category,
    dictionary,
    facetCounts,
    filters,
    groups: filterGroups,
    onTag: handleTag,
  }
  const lengthCounts = facetCounts.length
  const searchPlaceholder = isHair
    ? m.catalog_browser_search_hairstyles_tags_or_prompts()
    : m.catalog_browser_search_names_tags_or_prompts()

  return (
    <>
      <SiteHeader wide />
      <div className='bg-background/85 sticky top-14 z-20 border-b backdrop-blur-md'>
        <div
          className={cn(
            'flex flex-wrap items-center gap-x-3 gap-y-2 px-4 md:flex-nowrap md:gap-4 md:px-6',
            isHair ? 'py-2 md:h-14 md:py-0' : 'py-2.5'
          )}
        >
          <div className='flex shrink-0 items-baseline gap-2 whitespace-nowrap'>
            <h1 className='text-lg font-semibold tracking-tight md:text-xl'>
              {BROWSER_TITLES[category]}
            </h1>
            <span className='text-muted-foreground hidden text-sm sm:inline'>
              {m.catalog_browser_total()}{' '}
              <span className='text-foreground tabular-nums'>
                {categoryLive.length}
              </span>{' '}
              {m.catalog_browser_items()}
            </span>
          </div>

          <div
            className={cn(
              'relative order-3 min-w-0 flex-1 md:order-0 md:max-w-md md:basis-auto',
              isHair ? 'basis-1/2' : 'basis-full'
            )}
          >
            <SearchIcon className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2' />
            <SearchInput
              aria-label={m.catalog_browser_search_resources()}
              className={cn('pr-10 pl-9', isHair ? 'h-8' : 'h-10')}
              clearOnEscape
              key={category}
              onSearch={handleQuery}
              placeholder={searchPlaceholder}
              value={query}
            />
            {query ? (
              <Button
                aria-label={m.catalog_browser_clear_search()}
                className='absolute top-1/2 right-1 -translate-y-1/2'
                onClick={clearQuery}
                size='icon'
                variant='ghost'
              >
                <XIcon />
              </Button>
            ) : null}
          </div>

          {isHair ? (
            <div className='order-4 shrink-0 md:order-0'>
              <LengthFilter
                counts={lengthCounts}
                dictionary={dictionary}
                onClear={clearLengths}
                onTag={handleTag}
                tags={tags}
              />
            </div>
          ) : null}

          <div className='ml-auto flex items-center gap-2'>
            {isHair ? (
              <ToggleGroup
                aria-label={m.catalog_browser_gender_51()}
                onValueChange={handleGenderSegment}
                spacing={0}
                value={[gender]}
                variant='outline'
              >
                <ToggleGroupItem value='all'>
                  {m.catalog_browser_all()}
                </ToggleGroupItem>
                <ToggleGroupItem value='female'>
                  {m.catalog_browser_women()}
                </ToggleGroupItem>
                <ToggleGroupItem value='male'>
                  {m.catalog_browser_men()}
                </ToggleGroupItem>
              </ToggleGroup>
            ) : null}

            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    className='md:hidden'
                    size={isHair ? 'icon' : 'lg'}
                    variant='outline'
                  />
                }
              >
                <SlidersHorizontalIcon />
                <span className={isHair ? 'sr-only' : undefined}>
                  {m.catalog_browser_filters()}
                </span>
                {activeCount > 0 && !isHair ? (
                  <Badge className='tabular-nums'>{activeCount}</Badge>
                ) : null}
              </SheetTrigger>
              <SheetContent className='w-80' side='left'>
                <SheetHeader>
                  <SheetTitle>{m.catalog_browser_filters()}</SheetTitle>
                  <SheetDescription>
                    {CATEGORY_LABELS[category]} {m.catalog_browser_showing()}{' '}
                    {visible.length} {m.catalog_browser_items()}
                  </SheetDescription>
                </SheetHeader>
                <ScrollArea className='min-h-0 flex-1 px-4'>
                  <FilterPanel idPrefix='sheet' {...panelProps} />
                </ScrollArea>
                <SheetFooter>
                  <Button
                    disabled={!hasFilters}
                    onClick={clearAll}
                    variant='outline'
                  >
                    {m.catalog_browser_clear_filters()}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      <div
        className='md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:data-[collapsed=true]:grid-cols-[0_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]'
        data-collapsed={!sidebarOpen}
      >
        <aside
          aria-label={m.catalog_browser_filters()}
          className={cn(
            'bg-sidebar text-sidebar-foreground sticky hidden min-h-0 min-w-0 flex-col border-r data-[collapsed=true]:border-r-0 md:flex',
            isHair
              ? 'top-28.25 h-[calc(100svh-7.0625rem)]'
              : 'top-29.25 h-[calc(100svh-7.3125rem)]'
          )}
          data-collapsed={!sidebarOpen}
        >
          <FilterSidebarControls
            activeCount={activeCount}
            onToggle={toggleSidebar}
            open={sidebarOpen}
            sidebarId={sidebarId}
          />
          <ScrollArea
            className={cn('min-h-0 flex-1', !sidebarOpen && 'hidden')}
            id={sidebarId}
          >
            <div className='p-3 pb-8'>
              <FilterPanel idPrefix='side' {...panelProps} />
            </div>
          </ScrollArea>
        </aside>

        <main
          className='grid min-w-0 content-start gap-4 px-4 py-4 md:px-6 md:py-5 md:data-[collapsed=true]:pl-10'
          data-collapsed={!sidebarOpen}
        >
          <div className='flex min-h-8 flex-wrap items-center gap-2'>
            <p aria-live='polite' className='text-muted-foreground text-sm'>
              {m.catalog_browser_showing_56()}{' '}
              <span className='text-foreground font-medium tabular-nums'>
                {visible.length}
              </span>{' '}
              {m.catalog_browser_items()}
            </p>
            {activeConditions.map((condition) => (
              <ActiveFilter
                key={condition.key}
                label={condition.label}
                onRemove={condition.remove}
              />
            ))}
            {hasFilters ? (
              <Button
                className='text-muted-foreground h-7 px-1 text-xs underline underline-offset-4'
                onClick={clearAll}
                size='sm'
                variant='link'
              >
                {m.catalog_browser_clear_all()}
              </Button>
            ) : null}
            {isHair ? (
              <ToggleGroup
                aria-label={m.catalog_browser_results_view()}
                className='ml-auto'
                onValueChange={handleView}
                spacing={0}
                value={[view]}
                variant='outline'
              >
                {(['grouped', 'flat'] as const).map((value) => (
                  <ToggleGroupItem
                    className='text-xs'
                    key={value}
                    value={value}
                  >
                    {VIEW_LABELS[value]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            ) : null}
          </div>

          <ResultsContent
            activeConditions={activeConditions}
            clearAll={clearAll}
            groupedSections={groupedSections}
            hasFilters={hasFilters}
            search={search}
            visible={visible}
          />
        </main>
      </div>
    </>
  )
}

export function CatalogBrowserFallback({
  category,
}: {
  category: BrowseCategory
}) {
  const isHair = category === 'hair'
  return (
    <div aria-busy='true'>
      <SiteHeader wide />
      <div className='bg-background/85 sticky top-14 z-20 border-b backdrop-blur-md'>
        <div
          className={cn(
            'flex flex-wrap items-center gap-x-3 gap-y-2 px-4 md:flex-nowrap md:gap-4 md:px-6',
            isHair ? 'py-2 md:h-14 md:py-0' : 'py-2.5'
          )}
        >
          <Skeleton className='h-7 w-20 shrink-0 sm:w-36' />
          <Skeleton
            className={cn(
              'order-3 min-w-0 flex-1 rounded-full md:order-0 md:max-w-md md:basis-auto',
              isHair ? 'h-8 basis-1/2' : 'h-10 basis-full'
            )}
          />
          {isHair ? (
            <Skeleton className='order-4 h-8 w-28 shrink-0 rounded-full md:order-0' />
          ) : null}
          <div className='ml-auto flex items-center gap-2'>
            {isHair ? <Skeleton className='h-8 w-28 rounded-full' /> : null}
            <Skeleton
              className={cn(
                'rounded-full md:hidden',
                isHair ? 'size-8' : 'h-9 w-24'
              )}
            />
          </div>
        </div>
      </div>
      <div className='md:grid md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]'>
        <div
          className={cn(
            'bg-sidebar sticky hidden flex-col border-r md:flex',
            isHair
              ? 'top-28.25 h-[calc(100svh-7.0625rem)]'
              : 'top-29.25 h-[calc(100svh-7.3125rem)]'
          )}
        >
          <div className='flex h-12 shrink-0 items-center justify-between border-b px-3'>
            <Skeleton className='h-5 w-12' />
          </div>
          <Skeleton className='absolute top-4 -right-3.5 z-10 h-11 w-7 rounded-full' />
          <div className='grid gap-2 overflow-hidden p-3'>
            {Array.from({ length: 5 }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 骨架屏没有业务 id
              <Skeleton className='h-24 rounded-lg' key={index} />
            ))}
          </div>
        </div>
        <div className='grid content-start gap-4 px-4 py-4 md:px-6 md:py-5'>
          <Skeleton className='h-8 w-64' />
          <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
            {Array.from({ length: 10 }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 骨架屏没有业务 id
              <li className='overflow-hidden rounded-2xl' key={index}>
                <Skeleton className='aspect-4/5 rounded-none' />
                <Skeleton className='h-16 rounded-none' />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
