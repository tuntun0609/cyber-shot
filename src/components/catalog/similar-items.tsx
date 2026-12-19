import { Link } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useCallback, useEffect, useRef } from 'react'
import { getActionTracker } from '@/lib/analytics'
import { itemFacetTags } from '@/lib/catalog/browse/search'
import { contentLanguage, itemName } from '@/lib/catalog/translations'
import type { ItemView } from '@/lib/catalog/view'
import { itemCardTagLine } from '@/lib/catalog/view'
import * as m from '@/paraglide/messages'
import { CardThumbnail } from './card-thumbnail'

type SimilarItem = Pick<
  ItemView,
  | 'category'
  | 'id'
  | 'name'
  | 'names'
  | 'tags'
  | 'tagEntries'
  | 'thumbSrc'
  | 'thumbAspectRatio'
>

export function SimilarItems({
  item,
  items,
}: {
  item: ItemView
  items: SimilarItem[]
}) {
  const list = useRef<HTMLUListElement>(null)
  const trackCard = useCallback(
    (name: 'similar_hair_impression' | 'similar_hair_click', index: number) => {
      const card = items[index]
      if (item.category === 'hair' && card) {
        getActionTracker()(name, {
          source_id: item.id,
          target_id: card.id,
          position: index + 1,
        })
      }
    },
    [item.category, item.id, items]
  )
  const trackClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      trackCard('similar_hair_click', Number(event.currentTarget.dataset.index))
    },
    [trackCard]
  )
  useEffect(() => {
    if (
      !list.current ||
      item.category !== 'hair' ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return
    }
    const cards = Array.from(list.current.children)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            trackCard('similar_hair_impression', cards.indexOf(entry.target))
          }
        }
      },
      { threshold: 0.5 }
    )
    for (const card of cards) {
      observer.observe(card)
    }
    return () => observer.disconnect()
  }, [item.category, trackCard])
  const [first] = items
  if (!first) {
    return null
  }
  const shared = itemFacetTags(first)
  const tag = itemFacetTags(item).find((value) => shared.includes(value))
  const entry = item.tagEntries?.find(({ zh }) => zh === tag)
  return (
    <section
      aria-labelledby='similar-heading'
      className='grid gap-4 border-t pt-6'
    >
      <header className='flex items-center justify-between gap-3'>
        <h2 className='text-xl font-semibold' id='similar-heading'>
          {m.item_detail_similar()}
        </h2>
        <Link
          className='text-muted-foreground hover:text-foreground inline-flex min-h-10 items-center gap-1 text-sm'
          rel='nofollow'
          search={{ t: entry ? `id:${entry.id}` : tag }}
          to={item.category === 'pose' ? '/pose' : '/hair'}
        >
          {m.item_detail_more()}
          <ArrowRightIcon aria-hidden='true' className='size-4' />
        </Link>
      </header>
      <ul className='grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4' ref={list}>
        {items.map((card, index) => (
          <li className='min-w-0' key={card.id}>
            <Link
              className='ring-foreground/8 can-hover:hover:ring-foreground/20 can-hover:hover:-translate-y-0.5 bg-card block h-full overflow-hidden rounded-2xl ring-1 transition motion-reduce:transition-none'
              data-index={index}
              onClick={trackClick}
              params={{ category: card.category, id: String(card.id) }}
              to='/$category/$id'
            >
              <CardThumbnail
                alt=''
                item={card}
                sizes='(min-width: 1152px) 17rem, (min-width: 768px) 24vw, 48vw'
              />
              <div className='grid gap-1 p-3'>
                <h3
                  className='line-clamp-2 text-sm font-medium'
                  lang={contentLanguage(card.names)}
                >
                  {itemName(card)}
                </h3>
                <p className='text-muted-foreground truncate text-xs'>
                  {itemCardTagLine(card)}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
