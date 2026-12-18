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
import { DESCRIPTION_MAX, PROMPT_MAX } from '@/lib/admin/schema'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'
import { cn } from '@/lib/utils'

const LANGUAGES = [
  {
    prompt: 'promptZh',
    description: 'descriptionZh',
    label: '中文',
    locale: 'zh',
  },
  {
    prompt: 'promptEn',
    description: 'descriptionEn',
    label: '英文',
    locale: 'en',
  },
  {
    prompt: 'promptJa',
    description: 'descriptionJa',
    label: '日文',
    locale: 'ja',
  },
] as const
type Language = (typeof LANGUAGES)[number]
type Kind = 'prompt' | 'description'
type TextField = Language[Kind]
export type ItemTextDraft = Partial<Record<TextField, string>>
export interface TextEditorHandle {
  focusField: (field: string) => void
}

const COLUMN = 'grid min-w-0 gap-2 @lg:row-span-2 @lg:grid-rows-subgrid'
const HEADING = 'flex min-h-7 items-center justify-between gap-2'
const SURFACE =
  'border-border rounded-2xl border px-4 py-3 text-base leading-7 md:text-sm md:leading-6'

export function ItemTextEditor({
  kind,
  onChange,
  ref,
  values,
}: {
  kind: Kind
  onChange: (field: TextField, value: string) => void
  ref?: Ref<TextEditorHandle>
  values: ItemTextDraft
}) {
  const [active, setActive] = useState<Language>(
    () => LANGUAGES.find((lang) => !values[lang[kind]]?.trim()) ?? LANGUAGES[0]
  )
  const input = useRef<HTMLTextAreaElement>(null)
  const select = useCallback(
    ([field]: unknown[]) => {
      const language = LANGUAGES.find((lang) => lang[kind] === field)
      if (language) {
        setActive(language)
      }
    },
    [kind]
  )
  const focusField = useCallback(
    (field: string) => {
      const language = LANGUAGES.find((lang) => lang[kind] === field)
      if (language) {
        // 保存校验和「编辑原文」都可能指向尚未挂载的输入框。
        flushSync(() => setActive(language))
        input.current?.focus()
      }
    },
    [kind]
  )
  useImperativeHandle(ref, () => ({ focusField }), [focusField])
  const editSource = useCallback(
    () => focusField(LANGUAGES[0][kind]),
    [focusField, kind]
  )
  const activeField = active[kind]
  const edit = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) =>
      onChange(activeField, event.currentTarget.value),
    [activeField, onChange]
  )
  const value = values[activeField] ?? ''
  const filled = LANGUAGES.filter((lang) => values[lang[kind]]?.trim()).length
  const translating = active.locale !== 'zh'
  const description = kind === 'description'
  const title = description ? '发型介绍' : '提示词'
  const maxLength = description ? DESCRIPTION_MAX : PROMPT_MAX
  const optional = description || active.locale === 'ja'
  const showPromptHint = kind === 'prompt' && active.locale === 'ja'
  const id = `${kind}-${active.locale}`

  return (
    <Card>
      <CardHeader className='flex flex-wrap items-center justify-between gap-3'>
        <div className='grid gap-1.5'>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {description
              ? '各语言均选填。留空时该语言的详情页隐藏介绍，搜索摘要优先使用同语言提示词。'
              : '中文和英文必填，日文可稍后补录。'}
          </CardDescription>
        </div>
        <span className='text-muted-foreground flex items-center gap-2 text-xs tabular-nums'>
          <span aria-hidden='true' className='flex gap-1'>
            {LANGUAGES.map(({ locale }, index) => (
              <span
                className={cn(
                  'bg-border h-1 w-3 rounded-full',
                  index < filled && 'bg-success'
                )}
                key={locale}
              />
            ))}
          </span>
          {filled} / 3 已填写
        </span>
      </CardHeader>
      <CardContent className='@container grid gap-3'>
        <ToggleGroup
          aria-label={`${title}编辑语言`}
          onValueChange={select}
          value={[activeField]}
          variant='outline'
        >
          {LANGUAGES.map(({ [kind]: field, label }) => (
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
                {values[LANGUAGES[0][kind]]?.trim() || '尚未填写中文原文'}
              </p>
            </aside>
          )}
          <div className={COLUMN}>
            <div className={HEADING}>
              <div className='flex items-center gap-2'>
                <Label htmlFor={id}>
                  {active.label}
                  {title}
                </Label>
                <Badge variant='outline'>{optional ? '选填' : '必填'}</Badge>
              </div>
              <span className='text-muted-foreground text-xs tabular-nums'>
                {value.length} / {maxLength}
              </span>
            </div>
            <Textarea
              aria-describedby={showPromptHint ? 'prompt-ja-hint' : undefined}
              className={cn(
                SURFACE,
                'bg-background max-h-96 min-h-40 resize-y'
              )}
              id={id}
              key={activeField}
              lang={LANGUAGE_TAG[active.locale]}
              maxLength={maxLength}
              name={activeField}
              onChange={edit}
              placeholder={`填写${active.label}{title}…`}
              ref={input}
              required={!optional}
              value={value}
            />
          </div>
        </div>
        {showPromptHint ? (
          <p className='text-muted-foreground text-xs' id='prompt-ja-hint'>
            日文选填；未填写时，日语页面会提示并提供英文复制。
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
