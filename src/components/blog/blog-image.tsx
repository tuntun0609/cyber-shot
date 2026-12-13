import type { ImgHTMLAttributes } from 'react'
import { ItemImage } from '@/components/catalog/item-image'
import { cn } from '@/lib/utils'

const IMAGE_WIDTHS = [320, 480, 640, 800, 960, 1280, 1600]

type BlogImageProps = Pick<
  ImgHTMLAttributes<HTMLImageElement>,
  'alt' | 'className' | 'src' | 'title'
> & {
  card?: 'landscape' | 'portrait'
}

export function BlogImage({
  alt,
  card,
  className,
  src,
  title,
}: BlogImageProps) {
  if (!src || typeof src !== 'string') {
    return null
  }

  return (
    <ItemImage
      alt={alt ?? ''}
      breakpoints={IMAGE_WIDTHS}
      className={cn(
        card ? 'rounded-xl object-cover' : 'rounded-lg',
        card === 'landscape' && 'aspect-3/2 self-start',
        card === 'portrait' && 'aspect-4/5',
        className
      )}
      sizes={
        card
          ? '(min-width: 1024px) 18rem, (min-width: 640px) 40vw, calc(100vw - 2rem)'
          : '(min-width: 1024px) 46rem, (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)'
      }
      src={src}
      title={title}
    />
  )
}
