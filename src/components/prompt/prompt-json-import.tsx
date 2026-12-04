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
import * as m from '@/paraglide/messages'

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
        error:
          cause instanceof Error
            ? cause.message
            : m.prompt_json_import_could_not_read_json(),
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
      toast.success(m.prompt_json_import_current_draft_replaced())
    }
  }, [changeOpen, onImport, preview])

  return (
    <Dialog onOpenChange={changeOpen} open={open}>
      <DialogTrigger disabled={disabled} render={<Button variant='outline' />}>
        <FileInputIcon aria-hidden='true' data-icon='inline-start' />
        {m.prompt_json_import_import_json()}
      </DialogTrigger>
      <DialogContent className='max-h-[90dvh] gap-4 overflow-y-auto overscroll-contain sm:max-w-lg'>
        <DialogHeader className='pr-7'>
          <DialogTitle>{m.prompt_json_import_import_prompt_json()}</DialogTitle>
          <DialogDescription>
            {m.prompt_json_import_paste_chinese_or_english_json_exported_her()}
          </DialogDescription>
        </DialogHeader>
        <div className='grid min-w-0 gap-2'>
          <Label htmlFor={inputId}>{m.prompt_json_import_prompt_json()}</Label>
          <Textarea
            aria-describedby={error ? feedbackId : undefined}
            aria-invalid={!!error}
            autoCapitalize='none'
            autoComplete='off'
            className='field-sizing-fixed h-36'
            id={inputId}
            onChange={changeSource}
            placeholder={m.prompt_json_import_paste_exported_json_here()}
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
                {m.prompt_json_import_recognized()} {preview.sections.length}{' '}
                {m.prompt_json_import_sections()}{' '}
                {preview.config.lang === 'zh' ? '中文' : m.lens_tool_english()}{' '}
                JSON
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
          <DialogClose render={<Button variant='outline' />}>
            {m.prompt_json_import_cancel()}
          </DialogClose>
          <Button disabled={!preview} onClick={apply}>
            {m.prompt_json_import_replace_current_draft()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
