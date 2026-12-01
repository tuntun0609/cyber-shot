import { CopyIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import { canvasBlob } from '@/lib/canvas'
import type { ItemView } from '@/lib/catalog/view'

async function loadHairPng(id: number): Promise<Blob> {
  const response = await fetch(`/api/hair-image/${id}`)
  if (!response.ok) {
    throw new Error('无法读取发型原图')
  }
  const blob = await response.blob()
  if (blob.type === 'image/png') {
    return blob
  }

  const bitmap = await createImageBitmap(blob)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('无法转换发型原图')
    }
    context.drawImage(bitmap, 0, 0)
    return await canvasBlob(canvas)
  } finally {
    bitmap.close()
  }
}

export function HairImageCopy({ item }: { item: ItemView }) {
  const [copying, setCopying] = useState(false)
  const handleCopy = useCallback(async () => {
    if (
      typeof navigator.clipboard?.write !== 'function' ||
      typeof ClipboardItem !== 'function'
    ) {
      toast.error('浏览器不支持复制图片，请打开原图后手动复制。')
      return
    }
    setCopying(true)
    try {
      // 点击时立即请求写入，让 Safari 在异步取图期间保留本次用户授权。
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': loadHairPng(item.id) }),
      ])
      toast.success(`已复制「${item.name}」发型原图`)
    } catch {
      toast.error('图片复制失败，请打开原图后手动复制。')
    } finally {
      setCopying(false)
    }
  }, [item.id, item.name])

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
            打开发型原图
          </span>
        </span>
      </a>
      <Button
        disabled={copying}
        onClick={handleCopy}
        size='sm'
        type='button'
        variant='outline'
      >
        <CopyIcon />
        {copying ? '复制中…' : '复制发型图片'}
      </Button>
    </div>
  )
}
