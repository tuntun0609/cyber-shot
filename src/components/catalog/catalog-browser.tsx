import { SearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { SiteHeader } from '@/components/site/site-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { facetGroups, filterByTags } from '@/lib/catalog/browse/facets'
import { HAIR_LENGTHS, hairLengthOf } from '@/lib/catalog/browse/hair-facets'
import type { CatalogView } from '@/lib/catalog/browse/search'
import {
  GENDER_FILTERS,
  HAIR_VIEWS,
  itemFacetTags,
  matchesGender,
  matchesItemQuery,
  orderHair,
} from '@/lib/catalog/browse/search'
import type { BrowseCategory, BrowseItemView } from '@/lib/catalog/view'
import { CATEGORY_LABELS, GENDER_LABELS } from '@/lib/catalog/view'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { FilterPanel, FilterSidebarControls } from './browser/filter-panel'
import { LengthFilter } from './browser/length-filter'
import { ActiveFilter, ResultsContent } from './browser/results'
import { useCatalogFilters } from './browser/use-catalog-filters'
import { useModalNavigation } from './browser/use-modal-navigation'
import { observePromptViews } from './prompt-views'

const BROWSER_TITLES: Record<BrowseCategory, string> = {
  get hair() {
    return m.blog_tools_hair_library()
  },
  get pose() {
    return m.blog_tools_pose_library()
  },
}

const VIEW_LABELS: Record<CatalogView, string> = {
  get popular() {
    return m.hair_most_liked()
  },
  get newest() {
    return m.hair_newest()
  },
  get flat() {
    return m.catalog_browser_grid()
  },
  get grouped() {
    return m.catalog_browser_group_by_length()
  },
}

const SIDEBAR_POSITION =
  'top-(--catalog-top) h-[calc(100svh-var(--catalog-top))]'

function catalogPosition(isHair: boolean) {
  return cn(
    '[--catalog-top:calc(var(--site-header-height)+var(--toolbar-height))]',
    isHair
      ? '[--toolbar-height:calc(5.5rem+1px)] md:[--toolbar-height:calc(3.5rem+1px)]'
      : '[--toolbar-height:calc(3.75rem+1px)]'
  )
}

export function CatalogBrowser({
  category,
  items,
}: {
  category: BrowseCategory
  items: BrowseItemView[]
}) {
  const isHair = category === 'hair'
  const locale = useLocale()
  const sidebarId = useId()
  const toolbarRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), [])

  useEffect(() => {
    const toolbar = toolbarRef.current
    const content = contentRef.current
    if (!(toolbar && content)) {
      return
    }

    // 窄屏下工具栏会随语言和筛选条件换行，侧栏和分组标题共用实际高度。
    const observer = new ResizeObserver(() => {
      content.style.setProperty('--toolbar-height', `${toolbar.offsetHeight}px`)
    })
    observer.observe(toolbar)
    return () => observer.disconnect()
  }, [])

  const {
    activeConditions,
    clearAll,
    clearLengths,
    clearQuery,
    dictionary,
    filters,
    handleGenderSegment,
    handleQuery,
    handleTag,
    handleView,
    search,
  } = useCatalogFilters(category, items)
  const { gender, query, tags, view } = filters
  const activeCount = activeConditions.length
  const hasFilters = activeCount > 0
  const categoryLive = useMemo(
    () =>
      items
        .filter((item) => item.category === category)
        .map((item) => ({
          ...item,
          facetTags: itemFacetTags(item),
        })),
    [category, items]
  )
  const baseMatched = useMemo(
    () =>
      categoryLive.filter(
        (item) =>
          matchesGender(item, gender) &&
          matchesItemQuery(item, query, item.facetTags)
      ),
    [categoryLive, gender, query]
  )
  const { counts, visible: matched } = useMemo(
    () => filterByTags(baseMatched, tags, category),
    [baseMatched, tags, category]
  )
  const visible = useMemo(
    () => (isHair ? orderHair(matched, view) : matched),
    [isHair, matched, view]
  )
  const groups = useMemo(
    () => facetGroups(categoryLive, category, locale),
    [categoryLive, category, locale]
  )
  const groupedSections = useMemo(() => {
    if (!isHair || view !== 'grouped') {
      return []
    }
    return [
      ...HAIR_LENGTHS.map(({ tag, label }) => ({
        key: tag,
        label: label({}, { locale }),
        items: visible.filter((item) => item.facetTags.includes(tag)),
      })),
      {
        key: 'unclassified',
        label: '',
        items: visible.filter((item) => !item.facetTags.some(hairLengthOf)),
      },
    ].filter((section) => section.items.length > 0)
  }, [isHair, locale, view, visible])

  const displayItems = useMemo(
    () =>
      groupedSections.length > 0
        ? groupedSections.flatMap((section) => section.items)
        : visible,
    [groupedSections, visible]
  )

  const modalId = useModalNavigation(category, displayItems, search)
  const results = useRef<HTMLElement>(null)
  useEffect(() => {
    if (isHair && displayItems.length && modalId === undefined) {
      return observePromptViews(results.current, 'catalog_card')
    }
  }, [isHair, displayItems, modalId])
  const panelProps = {
    category,
    dictionary,
    counts,
    groups,
    onTag: handleTag,
    tags,
  }
  const searchPlaceholder = isHair
    ? m.catalog_browser_search_hairstyles_tags_or_prompts()
    : m.catalog_browser_search_names_tags_or_prompts()

  return (
    <>
      <SiteHeader />
      <div
        className='bg-background/85 sticky top-(--site-header-height) z-20 border-b backdrop-blur-md'
        ref={toolbarRef}
      >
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
                counts={counts}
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
                {GENDER_FILTERS.map((value) => (
                  <ToggleGroupItem key={value} value={value}>
                    {value === 'all'
                      ? m.catalog_browser_all()
                      : GENDER_LABELS[value]}
                  </ToggleGroupItem>
                ))}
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
        className={cn(
          'md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:data-[collapsed=true]:grid-cols-[0_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]',
          catalogPosition(isHair)
        )}
        data-collapsed={!sidebarOpen}
        ref={contentRef}
      >
        <aside
          aria-label={m.catalog_browser_filters()}
          className={cn(
            'bg-sidebar text-sidebar-foreground sticky hidden min-h-0 min-w-0 flex-col border-r data-[collapsed=true]:border-r-0 md:flex',
            SIDEBAR_POSITION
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
          ref={results}
        >
          <div className='flex min-h-8 flex-wrap items-center gap-2'>
            <p aria-live='polite' className='text-muted-foreground text-sm'>
              {m.catalog_browser_showing_56()}{' '}
              <span className='text-foreground font-medium tabular-nums'>
                {visible.length}
              </span>{' '}
              {m.catalog_browser_items()}
            </p>
            {isHair && !hasFilters && visible.length > 0 && (
              <p className='text-muted-foreground order-last w-full text-xs xl:order-none xl:w-auto'>
                {m.hair_card_hint()}
              </p>
            )}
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
                {HAIR_VIEWS.map((value) => (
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
      <SiteHeader />
      <div className='bg-background/85 sticky top-(--site-header-height) z-20 border-b backdrop-blur-md'>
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
      <div
        className={cn(
          'md:grid md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]',
          catalogPosition(isHair)
        )}
      >
        <div
          className={cn(
            'bg-sidebar sticky hidden flex-col border-r md:flex',
            SIDEBAR_POSITION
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
