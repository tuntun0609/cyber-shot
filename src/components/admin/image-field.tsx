import { useServerFn } from '@tanstack/react-start'
import { ImageIcon } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { uploadImage } from '@/lib/admin/admin.functions'
import { MAX_IMAGE_BYTES } from '@/lib/admin/schema'

export interface UploadedImage {
  aspectRatio: number
  key: string
  name: string
  src: string
}

function readAspectRatio(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img.naturalWidth / img.naturalHeight)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('无法读取图片'))
    }
    img.src = url
  })
}

// 选择文件后立即上传到 R2，并在浏览器里读出原图宽高比
export function useImageUpload({
  onBusyChange,
  onUploaded,
}: {
  onBusyChange?: (busy: boolean) => void
  onUploaded?: (image: UploadedImage) => void
}) {
  const [image, setImage] = useState<UploadedImage | undefined>(undefined)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const upload = useServerFn(uploadImage)

  useEffect(
    () => () => {
      if (image) {
        URL.revokeObjectURL(image.src)
      }
    },
    [image]
  )

  const handleChange = useCallback(
    async ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
      const file = currentTarget.files?.[0]
      if (!file) {
        return
      }
      setBusy(true)
      setError('')
      onBusyChange?.(true)
      try {
        if (!file.size || file.size > MAX_IMAGE_BYTES) {
          throw new Error('图片大小需在 10 MB 以内')
        }
        const aspectRatio = await readAspectRatio(file)
        const body = new FormData()
        body.set('file', file)
        const uploaded = await upload({ data: body })
        if (!uploaded) {
          throw new Error('未能上传图片，请重试')
        }
        const result = {
          aspectRatio,
          key: uploaded.key,
          name: file.name,
          src: URL.createObjectURL(file),
        }
        setImage(result)
        onUploaded?.(result)
      } catch (cause) {
        currentTarget.value = ''
        const message = cause instanceof Error ? cause.message : '上传失败'
        setError(message)
        toast.error(message)
      } finally {
        setBusy(false)
        onBusyChange?.(false)
      }
    },
    [onBusyChange, onUploaded, upload]
  )

  return { busy, error, handleChange, image }
}

export function ImageField({
  aspectRatio,
  currentSrc,
  id,
  label,
  onUploaded,
}: {
  aspectRatio?: number
  currentSrc?: string
  id: string
  label: string
  onUploaded: (image: UploadedImage) => void
}) {
  const { busy, handleChange, image } = useImageUpload({ onUploaded })
  const src = image?.src ?? currentSrc
  return (
    <div className='grid w-full max-w-80 gap-2'>
      <Label htmlFor={id}>{label}</Label>
      <div
        className='bg-muted ring-foreground/8 dark:ring-foreground/10 flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl ring-1'
        style={{ aspectRatio: image?.aspectRatio ?? aspectRatio }}
      >
        {src ? (
          <img
            alt={label}
            className='size-full object-contain'
            height={192}
            src={src}
            width={192}
          />
        ) : (
          <div className='flex flex-col items-center gap-1'>
            <ImageIcon className='text-muted-foreground size-6' />
            <span className='text-muted-foreground text-xs'>暂无图片</span>
          </div>
        )}
      </div>
      <Input
        accept='image/png,image/jpeg,image/webp'
        disabled={busy}
        id={id}
        onChange={handleChange}
        type='file'
      />
      {busy ? <p className='text-muted-foreground text-xs'>上传中…</p> : null}
    </div>
  )
}
