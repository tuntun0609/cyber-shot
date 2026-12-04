import type { ChangeEvent, Ref } from 'react'
import { useCallback, useImperativeHandle, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { PROMPT_MAX } from '@/lib/admin/schema'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'
import { cn } from '@/lib/utils'

const LANGUAGES = [
  { field: 'promptZh', label: '中文', locale: 'zh' },
  { field: 'promptEn', label: '英文', locale: 'en' },
  { field: 'promptJa', label: '日文', locale: 'ja' },
] as const
type Language = (typeof LANGUAGES)[number]
type PromptField = Language['field']
export type PromptDraft = Partial<Record<PromptField, string>>
export interface PromptEditorHandle {
  focusField: (field: string) => void
}

const COLUMN = 'grid min-w-0 gap-2 @lg:row-span-2 @lg:grid-rows-subgrid'
const HEADING = 'flex min-h-7 items-center justify-between gap-2'
const SURFACE =
  'border-border rounded-2xl border px-4 py-3 text-base leading-7 md:text-sm md:leading-6'

export function ItemPromptEditor({
  onChange,
  ref,
  values,
}: {
  onChange: (field: PromptField, value: string) => void
  ref?: Ref<PromptEditorHandle>
  values: PromptDraft
}) {
  const [active, setActive] = useState<Language>(
    () => LANGUAGES.find(({ field }) => !values[field]?.trim()) ?? LANGUAGES[0]
  )
  const input = useRef<HTMLTextAreaElement>(null)
  const select = useCallback(([field]: unknown[]) => {
    const language = LANGUAGES.find((lang) => lang.field === field)
    if (language) {
      setActive(language)
    }
  }, [])
  const focusField = useCallback((field: string) => {
    const language = LANGUAGES.find((lang) => lang.field === field)
    if (language) {
      // 保存校验和「编辑原文」都可能指向尚未挂载的输入框。
      flushSync(() => setActive(language))
      input.current?.focus()
    }
  }, [])
  useImperativeHandle(ref, () => ({ focusField }), [focusField])
  const editSource = useCallback(() => focusField('promptZh'), [focusField])
  const edit = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) =>
      onChange(active.field, event.currentTarget.value),
    [active.field, onChange]
  )
  const value = values[active.field] ?? ''
  const filled = LANGUAGES.filter(({ field }) => values[field]?.trim()).length
  const translating = active.locale !== 'zh'
  const optional = active.locale === 'ja'
  const id = `prompt-${active.locale}`

  return (
    <Card>
      <CardHeader className='flex flex-wrap items-center justify-between gap-3'>
        <div className='grid gap-1.5'>
          <CardTitle>提示词</CardTitle>
          <CardDescription>中文和英文必填，日文可稍后补录。</CardDescription>
        </div>
        <span className='text-muted-foreground flex items-center gap-2 text-xs tabular-nums'>
          <span aria-hidden='true' className='flex gap-1'>
            {LANGUAGES.map(({ field }, index) => (
              <span
                className={cn(
                  'bg-border h-1 w-3 rounded-full',
                  index < filled && 'bg-success'
                )}
                key={field}
              />
            ))}
          </span>
          {filled} / 3 已填写
        </span>
      </CardHeader>
      <CardContent className='@container grid gap-3'>
        <ToggleGroup
          aria-label='提示词编辑语言'
          onValueChange={select}
          value={[active.field]}
          variant='outline'
        >
          {LANGUAGES.map(({ field, label }) => (
            <ToggleGroupItem
              aria-label={`${label}，${values[field]?.trim() ? '已填写' : '未填写'}`}
              className='aria-pressed:bg-primary aria-pressed:text-primary-foreground gap-2'
              key={field}
              value={field}
            >
              <span
                aria-hidden='true'
                className={cn(
                  'size-1.5 rounded-full border border-current',
                  values[field]?.trim() &&
                    'bg-success border-success group-aria-pressed/toggle:border-current group-aria-pressed/toggle:bg-current'
                )}
              />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div
          className={cn(
            'grid gap-x-4 gap-y-2',
            translating && '@lg:grid-cols-2'
          )}
        >
          {translating && (
            <aside aria-label='中文原文对照' className={COLUMN}>
              <div className={HEADING}>
                <span className='text-sm leading-none font-medium'>
                  中文原文
                </span>
                <Button
                  onClick={editSource}
                  size='xs'
                  type='button'
                  variant='outline'
                >
                  编辑原文
                </Button>
              </div>
              <p
                className={cn(
                  SURFACE,
                  'bg-muted max-h-48 overflow-auto wrap-anywhere whitespace-pre-wrap @lg:max-h-none @lg:[contain:size]'
                )}
                lang='zh-CN'
              >
                {values.promptZh?.trim() || '尚未填写中文原文'}
              </p>
            </aside>
          )}
          <div className={COLUMN}>
            <div className={HEADING}>
              <div className='flex items-center gap-2'>
                <Label htmlFor={id}>{active.label}提示词</Label>
                <Badge variant='outline'>{optional ? '选填' : '必填'}</Badge>
              </div>
              <span className='text-muted-foreground text-xs tabular-nums'>
                {value.length} / {PROMPT_MAX}
              </span>
            </div>
            <Textarea
              aria-describedby={optional ? 'prompt-ja-hint' : undefined}
              className={cn(
                SURFACE,
                'bg-background max-h-96 min-h-40 resize-y'
              )}
              id={id}
              key={active.field}
              lang={LANGUAGE_TAG[active.locale]}
              maxLength={PROMPT_MAX}
              name={active.field}
              onChange={edit}
              placeholder={`填写${active.label}提示词…`}
              ref={input}
              required={!optional}
              value={value}
            />
          </div>
        </div>
        {optional && (
          <p className='text-muted-foreground text-xs' id='prompt-ja-hint'>
            日文选填；未填写时，日语页面会提示并提供英文复制。
          </p>
        )}
      </CardContent>
    </Card>
  )
}
