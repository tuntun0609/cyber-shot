import { Image } from '@unpic/react/base'
import { useCallback, useState } from 'react'
import { transform } from 'unpic/providers/cloudflare'
import { cn } from '@/lib/utils'

const REMOTE_URL = /^https?:\/\//iu
function getDomain(src: string): string | null {
  if (!REMOTE_URL.test(src)) {
    return null
  }
  try {
    return new URL(src).host
  } catch {
    return null
  }
}

export function ItemImage({
  alt,
  aspectRatio,
  breakpoints,
  className,
  fit = 'cover',
  priority,
  sizes,
  src,
}: {
  alt: string
  aspectRatio?: number
  breakpoints?: number[]
  className?: string
  fit?: 'contain' | 'cover'
  priority?: boolean
  sizes?: string
  src: string
}) {
  // 转换失败（未开启 Transformations、额度用尽）时回退到原图
  const [failed, setFailed] = useState(false)
  const handleError = useCallback(() => setFailed(true), [])
  const domain = getDomain(src)
  const height = 1000
  const framed = aspectRatio !== undefined
  // 自然高度模式只在图片未加载时预留空间，加载后由原图比例撑开。
  const imageClassName = cn(
    framed
      ? 'absolute inset-0 size-full'
      : 'block aspect-[auto_4/5] h-auto w-full',
    framed && (fit === 'contain' ? 'object-contain' : 'object-cover'),
    className
  )

  if (!domain || failed) {
    return (
      <img
        alt={alt}
        className={imageClassName}
        decoding='async'
        fetchPriority={priority ? 'high' : undefined}
        height={framed ? height : undefined}
        loading={priority ? 'eager' : 'lazy'}
        src={src}
        width={framed ? Math.round(aspectRatio * height) : undefined}
      />
    )
  }

  return (
    <Image
      alt={alt}
      breakpoints={breakpoints}
      className={imageClassName}
      decoding='async'
      fetchPriority={priority ? 'high' : undefined}
      height={framed ? height : undefined}
      layout='fullWidth'
      loading={priority ? 'eager' : 'lazy'}
      onError={handleError}
      options={{ domain }}
      sizes={sizes}
      src={src}
      transformer={transform}
      unstyled
    />
  )
}
