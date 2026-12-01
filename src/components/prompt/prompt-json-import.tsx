import { FileInputIcon } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useId, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ItemView } from '@/lib/catalog/view'
import type { PromptConfig } from '@/lib/prompt/build'
import type { Lang } from '@/lib/prompt/fields'
import { parsePromptJson } from '@/lib/prompt/import'

export function PromptJsonImport({
  disabled,
  items,
  lang,
  onImport,
}: {
  disabled: boolean
  items: ItemView[]
  lang: Lang
  onImport: (config: PromptConfig) => void
}) {
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState('')
  const inputId = useId()
  const feedbackId = useId()

  const { preview, error } = useMemo(() => {
    if (!source.trim()) {
      return {}
    }
    try {
      return { preview: parsePromptJson(source, items, lang) }
    } catch (cause) {
      return {
        error: cause instanceof Error ? cause.message : '无法读取 JSON。',
      }
    }
  }, [items, lang, source])

  const changeOpen = useCallback((next: boolean) => {
    setSource('')
    setOpen(next)
  }, [])
  const changeSource = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) =>
      setSource(event.currentTarget.value),
    []
  )
  const apply = useCallback(() => {
    if (preview) {
      onImport(preview.config)
      changeOpen(false)
      toast.success('已替换当前草稿')
    }
  }, [changeOpen, onImport, preview])

  return (
    <Dialog onOpenChange={changeOpen} open={open}>
      <DialogTrigger disabled={disabled} render={<Button variant='outline' />}>
        <FileInputIcon aria-hidden='true' data-icon='inline-start' />
        导入 JSON
      </DialogTrigger>
      <DialogContent className='max-h-[90dvh] gap-4 overflow-y-auto overscroll-contain sm:max-w-lg'>
        <DialogHeader className='pr-7'>
          <DialogTitle>导入提示词 JSON</DialogTitle>
          <DialogDescription>
            粘贴本页生成的中英文
            JSON。确认替换后，未包含的字段会清空，已存版本不受影响。
          </DialogDescription>
        </DialogHeader>
        <div className='grid min-w-0 gap-2'>
          <Label htmlFor={inputId}>提示词 JSON</Label>
          <Textarea
            aria-describedby={error ? feedbackId : undefined}
            aria-invalid={!!error}
            autoCapitalize='none'
            autoComplete='off'
            className='field-sizing-fixed h-36'
            id={inputId}
            onChange={changeSource}
            placeholder={'{\n  "hair": { "color": "深棕" }\n}'}
            spellCheck={false}
            value={source}
          />
        </div>
        <div
          aria-live='polite'
          className='min-w-0 break-words empty:hidden'
          id={feedbackId}
        >
          {error ? <p className='text-destructive text-sm'>{error}</p> : null}
          {preview ? (
            <div className='bg-muted grid gap-1.5 rounded-2xl p-3'>
              <p className='text-sm font-medium'>
                已识别 {preview.sections.length} 个分块 ·{' '}
                {preview.config.lang === 'zh' ? '中文' : '英文'} JSON
              </p>
              <p className='text-muted-foreground text-sm'>
                {preview.sections.join('、')}
              </p>
              {preview.warnings.length ? (
                <ul className='text-muted-foreground list-disc space-y-1 border-t pt-2 pl-4 text-xs'>
                  {preview.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant='outline' />}>取消</DialogClose>
          <Button disabled={!preview} onClick={apply}>
            替换当前草稿
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
