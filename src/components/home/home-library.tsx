import { Link } from '@tanstack/react-router'
import { ArrowRightIcon, CheckIcon, CopyIcon, XIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { useCopy } from '@/components/catalog/copy-button'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import { matchesItemQuery } from '@/lib/catalog/browse/search'
import { homeSearchTerms } from '@/lib/catalog/home'
import { loadHomePreview } from '@/lib/catalog/home.functions'
import type { HomeCard } from '@/lib/catalog/home-data'
import { libraries } from '@/lib/catalog/home-data'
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
import { libraryImageSizes } from './home-image-sizes'

type Preview = (item: HomeCard | BrowseItemView) => void
const PAGE_SIZE = 12

function ResourceTile({
  item,
  onPreview,
}: {
  item: HomeCard | BrowseItemView
  onPreview: Preview
}) {
  const locale = useLocale()
  const { copied, copy } = useCopy('catalog_card')
  const [copying, setCopying] = useState(false)
  const name = itemName(item)
  const open = useCallback(() => onPreview(item), [item, onPreview])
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
  const pose = item.category === 'pose'
  const copyLabel =
    'promptZh' in item
      ? COPY_PROMPT_LABELS[itemPrompts(item, locale).selected.locale]()
      : m.prompt_tool_copy_prompt()
  const label = copied ? m.copy_button_copied() : copyLabel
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
      <Button
        aria-label={`${name} · ${label}`}
        className='text-muted-foreground absolute -right-2 bottom-0 h-10 w-9'
        disabled={copying}
        onClick={copyPrompt}
        size='icon'
        title={label}
        variant='ghost'
      >
        {copied ? <CheckIcon /> : <CopyIcon className='size-3.5' />}
      </Button>
    </li>
  )
}

function AllLink({ category }: { category: BrowseCategory }) {
  return (
    <Link
      className='text-muted-foreground hover:text-foreground inline-flex min-h-10 shrink-0 items-center gap-1 text-xs font-medium sm:gap-2 sm:text-sm'
      to={category === 'hair' ? '/hair' : '/pose'}
    >
      {category === 'hair' ? m.home_page_all_hair() : m.home_page_all_pose()}{' '}
      <ArrowRightIcon aria-hidden className='size-4' />
    </Link>
  )
}

function LibraryTitle({
  category,
  count,
}: {
  category: BrowseCategory
  count: number | undefined
}) {
  const hair = category === 'hair'
  return (
    <>
      {hair ? m.blog_tools_hair_library() : m.blog_tools_pose_library()}
      {count !== undefined && (
        <span className='text-muted-foreground ml-1.5 text-xs font-normal tabular-nums max-[390px]:hidden sm:ml-2.5 sm:text-sm'>
          {hair
            ? m.home_page_hair_count({ n: count })
            : m.home_page_pose_count({ n: count })}
        </span>
      )}
    </>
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
    <div className='grid gap-7 md:grid-cols-2 lg:gap-10'>
      <div className='flex flex-wrap items-center gap-x-4 border-b md:hidden'>
        {BROWSE_CATEGORY_ORDER.map((category) => (
          <button
            aria-pressed={active === category}
            className='text-muted-foreground aria-pressed:text-foreground aria-pressed:border-foreground min-h-11 cursor-pointer border-b-2 border-transparent text-base font-semibold tracking-tight min-[375px]:text-lg'
            key={category}
            onClick={selectLibrary}
            type='button'
            value={category}
          >
            <LibraryTitle category={category} count={counts?.[category]} />
          </button>
        ))}
        <div className='ml-auto'>
          <AllLink category={active} />
        </div>
      </div>
      {BROWSE_CATEGORY_ORDER.map((category) => (
        <section
          className={cn(
            '@container min-w-0',
            active !== category && 'max-md:hidden'
          )}
          key={category}
        >
          <div className='mb-9 hidden items-center justify-between md:flex'>
            <h2 className='text-2xl font-semibold tracking-tight'>
              <LibraryTitle category={category} count={counts?.[category]} />
            </h2>
            <AllLink category={category} />
          </div>
          <ul className='grid grid-cols-2 gap-2.5 lg:gap-4 @md:grid-cols-4'>
            {libraries[category].items.map((item) => (
              <ResourceTile item={item} key={item.id} onPreview={onPreview} />
            ))}
          </ul>
        </section>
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
