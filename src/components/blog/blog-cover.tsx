import { ItemImage } from '@/components/catalog/item-image'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

export function BlogCover({
  aspectRatio,
  category,
  className,
  cover,
  coverAlt,
  priority,
  sizes,
  title,
}: {
  aspectRatio: number
  category?: string
  className?: string
  cover?: string
  coverAlt?: string
  priority?: boolean
  sizes?: string
  title: string
}) {
  return (
    <div
      className={cn(
        'bg-muted ring-foreground/10 relative overflow-hidden ring-1',
        className
      )}
    >
      {cover ? (
        <ItemImage
          alt={coverAlt ?? title}
          aspectRatio={aspectRatio}
          className='bg-white transition-transform duration-300 group-hover:scale-[1.02]'
          priority={priority}
          sizes={sizes}
          src={cover}
        />
      ) : (
        <div className='bg-secondary flex size-full flex-col justify-between p-5 sm:p-6'>
          <span className='text-muted-foreground text-xs tracking-widest'>
            {category ?? m.blog_cover_studio_notes()}
          </span>
          <p className='font-heading text-foreground/85 line-clamp-2 text-lg font-semibold sm:text-xl'>
            {title}
          </p>
        </div>
      )}
    </div>
  )
}
