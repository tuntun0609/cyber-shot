import { Link } from '@tanstack/react-router'
import { HeartIcon, SearchXIcon, XIcon } from 'lucide-react'
import { CardThumbnail } from '@/components/catalog/card-thumbnail'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { itemLinkOptions } from '@/lib/catalog/browse/item-link'
import type { CatalogSearch } from '@/lib/catalog/browse/search'
import { contentLanguage, itemName } from '@/lib/catalog/translations'
import type { BrowseItemView } from '@/lib/catalog/view'
import { itemCardTagLine, itemImageAlt, itemPrompts } from '@/lib/catalog/view'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import { CardPromptCopy } from './card-prompt-copy'
import type { ActiveCondition } from './use-catalog-filters'

export function ActiveFilter({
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
  const keyLine = itemCardTagLine(item)
  const language = contentLanguage(item.names)
  const locale = getLocale()
  const { options, selected } = itemPrompts(item, locale)

  return (
    <li className='min-w-0'>
      <Card className='group can-hover:hover:ring-foreground/20 can-hover:hover:-translate-y-0.5 relative h-full gap-0 py-0 transition duration-200'>
        <div className='relative shrink-0'>
          <Link className='block' {...detailLink}>
            <CardThumbnail
              alt={itemImageAlt(item)}
              item={item}
              sizes='(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 28vw, (min-width: 640px) 33vw, 50vw'
            />
          </Link>
          {item.category !== 'hair' && item.gender === 'male' ? (
            <Badge
              className='absolute top-2 left-2 rounded-md bg-white/90 px-1.5 text-[11px] text-black shadow-sm'
              variant='secondary'
            >
              {m.catalog_browser_men()}
            </Badge>
          ) : null}
          <CardPromptCopy
            alwaysVisible={item.category === 'hair'}
            key={locale}
            options={options}
            selected={selected}
          />
        </div>
        <div className='flex flex-1 flex-col gap-1 p-3'>
          <Link
            className='can-hover:hover:text-primary min-w-0 truncate text-sm font-medium transition-colors'
            lang={language}
            title={
              locale !== 'zh' && language === 'zh-CN' ? m.original() : undefined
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

export function ResultsContent({
  activeConditions,
  clearAll,
  groupedSections,
  search,
  visible,
}: {
  activeConditions: ActiveCondition[]
  clearAll: () => void
  groupedSections: { items: BrowseItemView[]; key: string; label: string }[]
  search: CatalogSearch
  visible: BrowseItemView[]
}) {
  if (visible.length === 0) {
    const hasFilters = activeConditions.length > 0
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
        {hasFilters ? (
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
      <div>
        {groupedSections.map((section) => (
          <section
            className='grid gap-3 not-last:[&>ul]:mb-6'
            key={section.key}
          >
            {section.label !== '' && (
              <h2 className='bg-background sticky top-(--catalog-top) z-10 -mx-1 flex h-11 items-center gap-2 border-b px-1 text-base font-semibold md:h-12 md:text-lg'>
                {section.label}
                <Badge className='tabular-nums' variant='secondary'>
                  {section.items.length} {m.catalog_browser_items()}
                </Badge>
              </h2>
            )}
            <ItemsGrid items={section.items} search={search} />
          </section>
        ))}
      </div>
    )
  }

  return <ItemsGrid items={visible} search={search} />
}
