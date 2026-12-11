import type { ReactNode } from 'react'
import type { ItemView } from '@/lib/catalog/view'
import { ItemImage } from './item-image'

// 后台预览和前台卡片使用同一取景框，完整显示缩略图，用模糊背景补齐留白。
export function CardThumbnail({
  alt,
  fallback,
  item,
  sizes,
}: {
  alt: string
  fallback?: ReactNode
  item: Pick<ItemView, 'category' | 'thumbAspectRatio'> & { thumbSrc?: string }
  sizes: string
}) {
  const { category, thumbAspectRatio, thumbSrc } = item
  const frame = category === 'pose' ? (thumbAspectRatio ?? 3 / 4) : 4 / 5
  const ratio = thumbAspectRatio ?? frame
  return (
    <div
      className='bg-muted relative overflow-hidden'
      style={{ aspectRatio: frame }}
    >
      {thumbSrc ? (
        <>
          <div
            aria-hidden='true'
            className='absolute inset-0'
            style={{ transform: `scale(${Math.max(1, frame / ratio) * 1.1})` }}
          >
            <ItemImage
              alt=''
              aspectRatio={ratio}
              className='opacity-70 blur-2xl'
              sizes='64px'
              src={thumbSrc}
            />
          </div>
          <div className='absolute inset-0 flex items-center justify-center'>
            <div
              className='relative shrink-0'
              style={{
                height: `${Math.min(1, frame / ratio) * 100}%`,
                width: `${Math.min(1, ratio / frame) * 100}%`,
              }}
            >
              <ItemImage
                alt={alt}
                aspectRatio={ratio}
                sizes={sizes}
                src={thumbSrc}
              />
            </div>
          </div>
        </>
      ) : (
        fallback
      )}
    </div>
  )
}
