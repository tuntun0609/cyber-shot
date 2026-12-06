import { CopyIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import { getActionTracker } from '@/lib/analytics'
import { itemName } from '@/lib/catalog/translations'
import type { ItemView } from '@/lib/catalog/view'
import { prepareHairPng } from '@/lib/prompt/hair-image'
import * as m from '@/paraglide/messages'

const IMAGE_STATUS = {
  get failed() {
    return m.hair_image_copy_preparation_failed_retry()
  },
  get loading() {
    return m.hair_image_copy_preparing_original()
  },
  get unsupported() {
    return m.hair_image_copy_image_copying_is_not_supported_in_this_bro()
  },
}

export function HairImageCopy({ item }: { item: ItemView }) {
  const name = itemName(item)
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
    const track = getActionTracker()
    try {
      // 在点击事件里直接写入现成的 PNG，既保留用户授权，也不让剪贴板等待网络。
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': image }),
      ])
      track('copy_reference_image')
      toast.success(
        m.hair_image_copy_copied_the_original_hairstyle_image({
          v0: name,
        })
      )
    } catch {
      toast.error(
        m.hair_image_copy_could_not_copy_the_image_open_the_original()
      )
    } finally {
      setCopying(false)
    }
  }, [image, name])

  const statusLabel = typeof image === 'string' ? IMAGE_STATUS[image] : null

  return (
    <div className='flex flex-wrap items-center gap-3 border-t pt-4'>
      <a
        aria-label={m.hair_image_copy_open_original_hairstyle_image({
          v0: name,
        })}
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
          <span className='block truncate text-sm font-medium'>{name}</span>
          <span className='text-muted-foreground text-xs group-hover:underline'>
            {image === 'failed' || image === 'unsupported'
              ? m.hair_image_copy_open_original_to_copy_manually()
              : m.hair_image_copy_open_hairstyle_image()}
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
        {statusLabel ??
          (copying
            ? m.hair_image_copy_copying()
            : m.hair_image_copy_copy_hairstyle_image())}
      </Button>
    </div>
  )
}
