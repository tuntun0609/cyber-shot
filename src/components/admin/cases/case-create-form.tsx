import { useServerFn } from '@tanstack/react-start'
import { EyeIcon, ImageIcon, LinkIcon, UploadIcon } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useImageUpload } from '@/components/admin/image-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { saveCatalogCase } from '@/lib/admin/cases/case.functions'
import {
  CASE_PROMPT_LIMIT,
  parseCaseImageUrl,
} from '@/lib/admin/cases/case-schema'
import { CasePriorityField, useCasePriority } from './case-priority-field'

interface CaseImage {
  name: string
  src: string
  value: string
}

interface PreviewResult {
  dimensions?: string
  src: string
}

function readImageUrl(
  input: string,
  baseUrl?: string
): {
  error?: string
  image?: CaseImage
} {
  if (!input.trim()) {
    return {}
  }
  try {
    const { key, src } = parseCaseImageUrl(input.trim(), baseUrl)
    return {
      image: { name: key.split('/').at(-1) ?? key, src, value: input.trim() },
    }
  } catch (error) {
    return {
      error:
        error instanceof URIError || !(error instanceof Error)
          ? '无法识别原图地址，请重新复制'
          : error.message,
    }
  }
}

function CaseImagePreview({
  image,
  onResult,
  result,
}: {
  image?: CaseImage
  onResult: (result: PreviewResult) => void
  result?: PreviewResult
}) {
  const src = image?.src
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const img = ref.current
    if (!(img && src)) {
      return
    }
    let active = true
    const finish = (dimensions?: string) => {
      if (active) {
        onResult({ dimensions, src })
      }
    }
    img.decode().then(
      () => finish(`${img.naturalWidth} × ${img.naturalHeight} px`),
      () => finish()
    )
    return () => {
      active = false
    }
  }, [onResult, src])
  const waiting = src ? '正在读取原图…' : '等待添加图片'
  const placeholder = result ? '无法读取原图' : waiting
  return (
    <figure className='bg-card grid min-w-0 content-start gap-2 rounded-2xl border p-3'>
      <span className='text-xs font-medium'>原图预览</span>
      <div className='bg-muted relative grid h-40 place-items-center overflow-hidden rounded-xl bg-[repeating-conic-gradient(var(--border)_0_25%,transparent_0_50%)] bg-size-[14px_14px] sm:h-56'>
        {src ? (
          <img
            alt='待发布的案例原图'
            className='absolute inset-0 size-full object-contain'
            height={224}
            hidden={!result?.dimensions}
            key={src}
            ref={ref}
            referrerPolicy='no-referrer'
            src={src}
            width={280}
          />
        ) : null}
        {result?.dimensions ? null : (
          <div className='bg-card text-muted-foreground flex flex-col items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs'>
            <ImageIcon aria-hidden='true' className='size-5' />
            {placeholder}
          </div>
        )}
      </div>
      <figcaption aria-live='polite' className='grid min-w-0 gap-0.5 text-xs'>
        <span className='truncate font-medium' title={image?.name}>
          {image?.name ?? '尚未选择原图'}
        </span>
        <span className='text-muted-foreground tabular-nums'>
          {result?.dimensions ?? '按原始比例显示'}
        </span>
      </figcaption>
    </figure>
  )
}

function useCaseImage(
  imageBaseUrl: string | undefined,
  onBusyChange: (busy: boolean) => void
) {
  const [useFile, setUseFile] = useState(!imageBaseUrl)
  const [url, setUrl] = useState('')
  const [preview, setPreview] = useState<PreviewResult | undefined>(undefined)
  const upload = useImageUpload({ onBusyChange })
  const remote = readImageUrl(url, imageBaseUrl)
  const file = upload.image
  const local =
    file && !upload.error && !upload.busy
      ? { ...file, value: file.key }
      : undefined
  const image = useFile ? local : remote.image
  // 只允许发布当前来源中已成功显示的原图，不能沿用上一张图的加载结果。
  const result = preview?.src === image?.src ? preview : undefined
  const value = result?.dimensions ? image?.value : undefined
  const error =
    (useFile ? upload.error : remote.error) ||
    (result && !result.dimensions
      ? '无法读取原图，请检查地址或重新选择图片。'
      : '')
  const changeUrl = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value
      if (readImageUrl(next, imageBaseUrl).image?.src !== remote.image?.src) {
        setPreview(undefined)
      }
      setUrl(next)
    },
    [imageBaseUrl, remote.image?.src]
  )
  const selectUrl = useCallback(() => {
    if (useFile) {
      setPreview(undefined)
      setUseFile(false)
    }
  }, [useFile])
  const selectFile = useCallback(() => {
    if (!useFile) {
      setPreview(undefined)
      setUseFile(true)
    }
  }, [useFile])
  return {
    changeUrl,
    error,
    image,
    result,
    selectFile,
    selectUrl,
    setPreview,
    upload,
    url,
    useFile,
    value,
  }
}

export function CaseCreateForm({
  busy,
  imageBaseUrl,
  itemId,
  onBusyChange,
  onDone,
}: {
  busy: boolean
  imageBaseUrl?: string
  itemId: number
  onBusyChange: (busy: boolean) => void
  onDone: () => Promise<void>
}) {
  const id = useId()
  const save = useServerFn(saveCatalogCase)
  const [prompt, setPrompt] = useState('')
  const priority = useCasePriority()
  const featuredPriority = priority.value
  const {
    changeUrl,
    error,
    image,
    result,
    selectFile,
    selectUrl,
    setPreview,
    upload,
    url,
    useFile,
    value,
  } = useCaseImage(imageBaseUrl, onBusyChange)
  const changePrompt = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => setPrompt(e.target.value),
    []
  )
  const publish = useCallback(async () => {
    if (busy || !value || featuredPriority === undefined) {
      return
    }
    onBusyChange(true)
    try {
      await save({
        data: { featuredPriority, image: value, itemId, mode: 'add', prompt },
      })
      toast.success('成图案例已发布')
      await onDone()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '发布失败')
    } finally {
      onBusyChange(false)
    }
  }, [
    busy,
    featuredPriority,
    itemId,
    onBusyChange,
    onDone,
    prompt,
    save,
    value,
  ])

  return (
    <fieldset className='grid min-w-0' disabled={busy}>
      <div className='grid min-w-0 items-start gap-5 p-5 sm:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]'>
        <CaseImagePreview image={image} onResult={setPreview} result={result} />
        <div className='grid min-w-0 gap-5'>
          <div className='grid gap-2'>
            <Label htmlFor={`${id}-image`}>
              案例图片{' '}
              <span className='text-muted-foreground text-xs font-normal'>
                必填
              </span>
            </Label>
            <fieldset className='bg-muted flex w-fit gap-0.5 rounded-full border p-0.5'>
              <legend className='sr-only'>图片来源</legend>
              <Button
                aria-pressed={!useFile}
                disabled={!imageBaseUrl || busy}
                onClick={selectUrl}
                size='sm'
                variant={useFile ? 'ghost' : 'outline'}
              >
                <LinkIcon aria-hidden='true' />
                图床地址
              </Button>
              <Button
                aria-pressed={useFile}
                disabled={busy}
                onClick={selectFile}
                size='sm'
                variant={useFile ? 'outline' : 'ghost'}
              >
                <UploadIcon aria-hidden='true' />
                本地上传
              </Button>
            </fieldset>
            {useFile ? (
              <label className='bg-card focus-within:ring-ring/30 relative grid justify-items-center gap-1.5 rounded-2xl border border-dashed px-3 py-5 text-center focus-within:ring-3'>
                <UploadIcon
                  aria-hidden='true'
                  className='text-muted-foreground size-5'
                />
                <span className='font-medium'>
                  {upload.busy ? '上传中…' : '选择或拖入一张成图'}
                </span>
                <span className='text-muted-foreground text-xs'>
                  PNG、JPG、WebP · 最大 10 MB
                </span>
                <input
                  accept='image/png,image/jpeg,image/webp'
                  aria-describedby={error ? `${id}-error` : undefined}
                  aria-label='上传本地成图'
                  className='absolute inset-0 size-full cursor-pointer opacity-0'
                  disabled={busy}
                  id={`${id}-image`}
                  onChange={upload.handleChange}
                  type='file'
                />
              </label>
            ) : (
              <>
                <div className='relative'>
                  <LinkIcon
                    aria-hidden='true'
                    className='text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2'
                  />
                  <Input
                    aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
                    aria-invalid={!!error}
                    aria-label='本站图床原图地址'
                    className='h-10 pl-10'
                    id={`${id}-image`}
                    maxLength={2048}
                    onChange={changeUrl}
                    placeholder={`${imageBaseUrl}/…`}
                    type='url'
                    value={url}
                  />
                </div>
                <p className='text-muted-foreground text-xs' id={`${id}-hint`}>
                  仅支持本站图床原图，不支持缩略图链接。
                </p>
              </>
            )}
            {error ? (
              <p
                className='text-destructive text-xs'
                id={`${id}-error`}
                role='status'
              >
                {error}
              </p>
            ) : null}
          </div>
          <div className='grid gap-2'>
            <Label htmlFor={`${id}-prompt`}>
              完整生成提示词{' '}
              <span className='text-muted-foreground text-xs font-normal'>
                选填
              </span>
            </Label>
            <Textarea
              className='max-h-52 min-h-24 overflow-y-auto'
              id={`${id}-prompt`}
              maxLength={CASE_PROMPT_LIMIT}
              onChange={changePrompt}
              placeholder='填写生成这张图时实际使用的提示词'
              value={prompt}
            />
            <span className='text-muted-foreground text-right text-xs tabular-nums'>
              {prompt.length.toLocaleString('zh-CN')} /{' '}
              {CASE_PROMPT_LIMIT.toLocaleString('zh-CN')}
            </span>
          </div>
          <CasePriorityField {...priority} />
        </div>
      </div>
      <div className='bg-card flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3'>
        <div className='text-muted-foreground flex items-center gap-2 text-xs'>
          <EyeIcon aria-hidden='true' className='size-4' />
          <div>
            <p className='text-foreground font-medium'>免审核，发布即公开</p>
            <p>作者：当前登录账号</p>
          </div>
        </div>
        <Button
          disabled={busy || !value || featuredPriority === undefined}
          onClick={publish}
        >
          {busy && !upload.busy ? '发布中…' : '保存并发布'}
        </Button>
      </div>
    </fieldset>
  )
}
