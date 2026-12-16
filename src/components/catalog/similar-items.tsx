import { Link } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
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
      <ul className='grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'>
        {items.map((card) => (
          <li className='min-w-0' key={card.id}>
            <Link
              className='ring-foreground/8 can-hover:hover:ring-foreground/20 can-hover:hover:-translate-y-0.5 bg-card block h-full overflow-hidden rounded-2xl ring-1 transition motion-reduce:transition-none'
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
