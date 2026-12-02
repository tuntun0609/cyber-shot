import { CopyIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import type { ItemView } from '@/lib/catalog/view'
import { prepareHairPng } from '@/lib/prompt/hair-image'

const IMAGE_STATUS = {
  failed: '准备失败，重试',
  loading: '正在准备原图…',
  unsupported: '浏览器不支持复制图片',
}

export function HairImageCopy({ item }: { item: ItemView }) {
  const [image, setImage] = useState<Blob | keyof typeof IMAGE_STATUS>(
    'loading'
  )
  const [copying, setCopying] = useState(false)

  useEffect(() => {
    if (image !== 'loading') {
      return
    }
    if (
      typeof navigator.clipboard?.write !== 'function' ||
      typeof ClipboardItem !== 'function'
    ) {
      setImage('unsupported')
      return
    }
    return prepareHairPng(item.id, (png) => setImage(png ?? 'failed'))
  }, [image, item.id])

  const handleCopy = useCallback(async () => {
    if (image === 'failed') {
      setImage('loading')
      return
    }
    if (typeof image === 'string') {
      return
    }
    setCopying(true)
    try {
      // 在点击事件里直接写入现成的 PNG，既保留用户授权，也不让剪贴板等待网络。
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': image }),
      ])
      toast.success(`已复制「${item.name}」发型原图`)
    } catch {
      toast.error('图片复制失败，请打开原图后手动复制。')
    } finally {
      setCopying(false)
    }
  }, [image, item.name])

  const statusLabel = typeof image === 'string' ? IMAGE_STATUS[image] : null

  return (
    <div className='flex flex-wrap items-center gap-3 border-t pt-4'>
      <a
        aria-label={`打开「${item.name}」发型原图`}
        className='group flex min-w-0 flex-1 items-center gap-3'
        href={item.imageSrc}
        rel='noopener noreferrer'
        target='_blank'
      >
        <span className='bg-muted relative size-12 shrink-0 overflow-hidden rounded-lg'>
          <ItemImage
            alt=''
            aspectRatio={item.thumbAspectRatio ?? 3 / 4}
            sizes='48px'
            src={item.thumbSrc}
          />
        </span>
        <span className='min-w-0'>
          <span className='block truncate text-sm font-medium'>
            {item.name}
          </span>
          <span className='text-muted-foreground text-xs group-hover:underline'>
            {image === 'failed' || image === 'unsupported'
              ? '打开原图手动复制'
              : '打开发型原图'}
          </span>
        </span>
      </a>
      <Button
        disabled={copying || image === 'loading' || image === 'unsupported'}
        onClick={handleCopy}
        size='sm'
        type='button'
        variant='outline'
      >
        <CopyIcon />
        {statusLabel ?? (copying ? '复制中…' : '复制发型图片')}
      </Button>
    </div>
  )
}
