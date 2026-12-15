import { Link } from '@tanstack/react-router'
import { ArrowRightIcon, CheckIcon, CopyIcon, XIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { useCopy } from '@/components/catalog/copy-button'
import { ItemImage } from '@/components/catalog/item-image'
import { Button, buttonVariants } from '@/components/ui/button'
import { matchesItemQuery } from '@/lib/catalog/browse/search'
import { homeSearchTerms } from '@/lib/catalog/home'
import { loadHomePreview } from '@/lib/catalog/home.functions'
import type { HomeCard } from '@/lib/catalog/home-data'
import { gallery, libraries } from '@/lib/catalog/home-data'
import { contentLanguage, itemName } from '@/lib/catalog/translations'
import type { BrowseCategory, BrowseItemView } from '@/lib/catalog/view'
import {
  BROWSE_CATEGORY_ORDER,
  COPY_PROMPT_LABELS,
  isBrowseCategory,
  itemPrompts,
} from '@/lib/catalog/view'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import './home-showcase.css'
import { galleryImageSizes, libraryImageSizes } from './home-image-sizes'

type Preview = (item: HomeCard | BrowseItemView) => void
const PAGE_SIZE = 12

function ResourceCopy({
  className,
  item,
  onPreview,
}: {
  className?: string
  item: HomeCard | BrowseItemView
  onPreview: Preview
}) {
  const locale = useLocale()
  const { copied, copy } = useCopy('catalog_card')
  const [copying, setCopying] = useState(false)
  const name = itemName(item)
  const copyPrompt = useCallback(async () => {
    setCopying(true)
    try {
      const detail =
        'promptZh' in item
          ? item
          : await loadHomePreview({
              data: { category: item.category, id: item.id },
            })
      if (!detail) {
        toast.error(m.likes_resource_unavailable())
        return
      }
      if (!(await copy(itemPrompts(detail, locale).selected.text))) {
        onPreview(detail)
      }
    } catch {
      toast.error(m.home_page_search_failed())
    } finally {
      setCopying(false)
    }
  }, [copy, item, locale, onPreview])
  const copyLabel =
    'promptZh' in item
      ? COPY_PROMPT_LABELS[itemPrompts(item, locale).selected.locale]()
      : m.prompt_tool_copy_prompt()
  const label = copied ? m.copy_button_copied() : copyLabel
  return (
    <Button
      aria-label={`${name} · ${label}`}
      className={cn('text-muted-foreground h-10 w-9', className)}
      disabled={copying}
      onClick={copyPrompt}
      size='icon'
      title={label}
      variant='ghost'
    >
      {copied ? <CheckIcon /> : <CopyIcon className='size-3.5' />}
    </Button>
  )
}

function ResourceTile({
  item,
  onPreview,
}: {
  item: BrowseItemView
  onPreview: Preview
}) {
  const locale = useLocale()
  const name = itemName(item)
  const pose = item.category === 'pose'
  const open = useCallback(() => onPreview(item), [item, onPreview])
  return (
    <li className='relative min-w-0'>
      <button
        className='group block w-full cursor-pointer rounded-2xl text-left'
        onClick={open}
        type='button'
      >
        <span
          className={cn(
            'ring-foreground/10 relative block aspect-4/5 overflow-hidden rounded-[13px] ring-1 lg:rounded-[19px]',
            pose ? 'bg-white' : 'bg-muted'
          )}
        >
          <ItemImage
            {...libraryImageSizes}
            alt=''
            aspectRatio={item.thumbAspectRatio ?? 4 / 5}
            className={cn(
              'can-hover:group-hover:scale-105 motion-safe:transition-transform motion-safe:duration-300',
              !pose && 'object-top'
            )}
            fit={pose ? 'contain' : 'cover'}
            src={item.thumbSrc}
          />
        </span>
        <span
          className='mt-1 flex min-h-10 items-center pr-7 text-xs font-medium sm:text-sm'
          lang={contentLanguage(item.names, locale)}
          title={name}
        >
          <span className='line-clamp-2 text-balance wrap-anywhere'>
            {name}
          </span>
        </span>
      </button>
      <ResourceCopy
        className='absolute -right-2 bottom-0'
        item={item}
        onPreview={onPreview}
      />
    </li>
  )
}

function LibraryPrint({
  item,
  onPreview,
}: {
  item: HomeCard
  onPreview: Preview
}) {
  const locale = useLocale()
  const pose = item.category === 'pose'
  const portrait = pose
    ? undefined
    : gallery.find(({ item: photo }) => photo.id === item.id)
  const name = itemName(item)
  const open = useCallback(() => onPreview(item), [item, onPreview])
  return (
    <li className='home-print relative min-w-0'>
      <button
        className='group block w-full cursor-pointer rounded-2xl text-left'
        onClick={open}
        type='button'
      >
        <span
          className={cn(
            'print-frame relative block aspect-3/4 overflow-hidden rounded-2xl lg:rounded-3xl',
            pose ? 'bg-card' : 'bg-stone-300'
          )}
        >
          {!!portrait && (
            <ItemImage
              {...galleryImageSizes}
              alt=''
              aspectRatio={3 / 4}
              className='print-portrait object-[50%_25%]'
              src={portrait.imageSrc}
            />
          )}
          <span
            className={cn(
              'absolute overflow-hidden',
              portrait ? 'print-inset bg-muted inset-0' : 'inset-0',
              pose &&
                'm-3 mix-blend-multiply lg:m-5 dark:mix-blend-screen dark:invert'
            )}
          >
            <ItemImage
              {...libraryImageSizes}
              alt=''
              aspectRatio={item.thumbAspectRatio ?? 3 / 4}
              className={cn(
                pose ? 'brightness-[0.625] contrast-[4]' : 'object-top',
                item.thumbHasSideFill && 'origin-top scale-[1.52]'
              )}
              fit={pose ? 'contain' : 'cover'}
              src={item.thumbSrc}
            />
          </span>
          {pose && (
            <svg
              aria-hidden
              className='print-guides text-muted-foreground/50 absolute inset-3 size-[calc(100%-1.5rem)]'
              fill='none'
              preserveAspectRatio='none'
              viewBox='0 0 160 220'
            >
              <path
                d='M0 13V0H13M147 0H160V13M160 207V220H147M13 220H0V207'
                stroke='currentColor'
                strokeWidth='2'
                vectorEffect='non-scaling-stroke'
              />
            </svg>
          )}
        </span>
        <span
          className='mt-2 flex min-h-10 items-center pr-8 text-xs font-medium sm:text-sm'
          lang={contentLanguage(item.names, locale)}
          title={name}
        >
          <span className='line-clamp-2 text-pretty wrap-anywhere'>{name}</span>
        </span>
      </button>
      <ResourceCopy
        className='absolute -right-1.5 bottom-0'
        item={item}
        onPreview={onPreview}
      />
    </li>
  )
}

function LibraryTitle({
  category,
  count,
}: {
  category: BrowseCategory
  count?: number
}) {
  const hair = category === 'hair'
  if (count === undefined) {
    return hair ? m.blog_tools_hair_library() : m.blog_tools_pose_library()
  }
  return (
    <>
      <span className='font-heading relative inline-block text-5xl leading-none font-bold tracking-[-0.07em] lg:text-[clamp(3.5rem,5.5vw,4.5rem)]'>
        {count}
        <svg
          aria-hidden
          className='absolute -bottom-[0.13em] -left-[5%] h-[0.18em] w-[110%] fill-indigo-400 dark:fill-indigo-300'
          preserveAspectRatio='none'
          viewBox='0 0 100 12'
        >
          <path d='M1 8C24 1 69 -2 96 3Q103 5 97 6C64 5 32 7 5 12Q-1 12 1 8Z' />
        </svg>
      </span>
      <span className='whitespace-nowrap'>
        {hair ? m.home_hair_count_label() : m.home_pose_count_label()}
      </span>
    </>
  )
}

function LibrarySpread({
  category,
  count,
  onPreview,
  active,
}: {
  category: BrowseCategory
  count?: number
  onPreview: Preview
  active: boolean
}) {
  const hair = category === 'hair'
  return (
    <section
      className={cn(
        'grid min-w-0 gap-6 lg:grid-cols-[22%_1fr] lg:items-center lg:gap-12',
        !active && 'max-md:hidden'
      )}
    >
      <div className='flex items-center justify-between gap-3 lg:block lg:pb-8'>
        <div>
          <h2 className='hidden flex-wrap items-baseline gap-x-3 gap-y-4 font-semibold tracking-tight md:flex md:text-xl lg:text-[clamp(1.25rem,2vw,1.625rem)]'>
            <LibraryTitle category={category} count={count} />
          </h2>
          <p className='text-muted-foreground text-sm leading-relaxed text-balance max-md:text-xs md:mt-4 lg:mt-6 lg:max-w-64 lg:text-base lg:leading-7'>
            {hair ? m.home_hair_intro() : m.home_pose_intro()}
          </p>
        </div>
        <Link
          className={cn(
            buttonVariants({ size: 'lg' }),
            'group hidden shrink-0 md:inline-flex lg:mt-8'
          )}
          to={hair ? '/hair' : '/pose'}
        >
          {hair ? m.home_page_all_hair() : m.home_page_all_pose()}
          <ArrowRightIcon
            aria-hidden
            className='can-hover:motion-safe:group-hover:translate-x-0.5 size-4 motion-safe:transition-transform'
          />
        </Link>
      </div>
      <ul
        className={cn(
          'grid grid-cols-2 items-start gap-x-3 gap-y-1 sm:grid-cols-4 md:gap-x-4 lg:gap-x-5',
          hair && 'sm:[&>li:nth-child(even)]:mt-8'
        )}
      >
        {libraries[category].items.map((item) => (
          <LibraryPrint item={item} key={item.id} onPreview={onPreview} />
        ))}
      </ul>
    </section>
  )
}

export function HomeLibraries({
  counts,
  onPreview,
}: {
  counts: Record<BrowseCategory, number> | null
  onPreview: Preview
}) {
  const [active, setActive] = useState<BrowseCategory>('hair')
  const selectLibrary = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    setActive(event.currentTarget.value === 'pose' ? 'pose' : 'hair')
  }, [])
  return (
    <div className='grid gap-4 md:gap-20 lg:gap-28'>
      <div className='flex flex-wrap items-center justify-between gap-2 md:hidden'>
        <div className='bg-muted inline-flex rounded-full p-1'>
          {BROWSE_CATEGORY_ORDER.map((category) => (
            <button
              aria-pressed={active === category}
              className='text-muted-foreground aria-pressed:text-foreground aria-pressed:bg-background aria-pressed:ring-foreground/5 group inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-semibold tracking-tight transition-colors aria-pressed:ring-1 max-[375px]:px-2 max-[375px]:text-xs'
              key={category}
              onClick={selectLibrary}
              type='button'
              value={category}
            >
              {category === 'hair'
                ? m.prompt_field_hair()
                : m.prompt_field_pose()}
              {counts !== null && (
                <span className='bg-background text-foreground group-aria-pressed:bg-primary group-aria-pressed:text-primary-foreground rounded-full px-1.5 py-0.5 text-xs font-bold tabular-nums transition-colors'>
                  {counts[category]}
                </span>
              )}
            </button>
          ))}
        </div>
        <Link
          className='inline-flex min-h-10 items-center gap-1 text-xs font-medium'
          to={active === 'hair' ? '/hair' : '/pose'}
        >
          {active === 'hair' ? m.home_page_all_hair() : m.home_page_all_pose()}
          <ArrowRightIcon aria-hidden className='size-4' />
        </Link>
      </div>
      {BROWSE_CATEGORY_ORDER.map((category) => (
        <LibrarySpread
          active={active === category}
          category={category}
          count={counts?.[category]}
          key={category}
          onPreview={onPreview}
        />
      ))}
    </div>
  )
}

export function HomeResults({
  items,
  onClear,
  onPreview,
  query,
}: {
  items: BrowseItemView[]
  onClear: () => void
  onPreview: Preview
  query: string
}) {
  const [filter, setFilter] = useState<BrowseCategory | 'all'>('all')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const more = useCallback(
    () => setLimit((previous) => previous + PAGE_SIZE),
    []
  )
  const selectFilter = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const { value } = event.currentTarget
    setFilter(isBrowseCategory(value) ? value : 'all')
    setLimit(PAGE_SIZE)
  }, [])
  const terms = homeSearchTerms(query, useLocale())
  const labels = {
    all: m.catalog_browser_all(),
    hair: m.prompt_field_hair(),
    pose: m.prompt_field_pose(),
  }
  const matches = items.filter((item) => {
    if (filter !== 'all' && item.category !== filter) {
      return false
    }
    return terms.some((term) => matchesItemQuery(item, term))
  })
  return (
    <section>
      <div className='mb-7 flex flex-wrap items-center justify-between gap-3 md:mb-9'>
        <h2
          aria-live='polite'
          className='text-xl font-semibold tracking-tight sm:text-2xl'
        >
          {m.home_page_results()}{' '}
          <span className='text-muted-foreground text-sm font-normal tabular-nums'>
            {matches.length}
          </span>
        </h2>
        <div className='flex items-center gap-1'>
          {(['all', ...BROWSE_CATEGORY_ORDER] as const).map((category) => (
            <Button
              aria-pressed={filter === category}
              key={category}
              onClick={selectFilter}
              value={category}
              variant={filter === category ? 'default' : 'ghost'}
            >
              {labels[category]}
            </Button>
          ))}
          <Button
            aria-label={m.catalog_browser_clear_search()}
            onClick={onClear}
            size='icon'
            title={m.catalog_browser_clear_search()}
            variant='outline'
          >
            <XIcon />
          </Button>
        </div>
      </div>
      {matches.length > 0 ? (
        <ul className='grid grid-cols-2 gap-x-4 gap-y-9 min-[500px]:grid-cols-3 md:grid-cols-6 md:gap-y-12'>
          {matches.slice(0, limit).map((item) => (
            <ResourceTile item={item} key={item.id} onPreview={onPreview} />
          ))}
        </ul>
      ) : (
        <div
          className='bg-card grid justify-items-center gap-4 rounded-2xl px-4 py-10 text-center'
          role='status'
        >
          <p>{m.catalog_browser_no_matching_resources()}</p>
          <Button onClick={onClear} variant='outline'>
            {m.catalog_browser_clear_search()}
          </Button>
        </div>
      )}
      {matches.length > limit && (
        <div className='mt-12 text-center'>
          <Button onClick={more} size='lg' variant='outline'>
            {m.home_page_more()}
          </Button>
        </div>
      )}
    </section>
  )
}
