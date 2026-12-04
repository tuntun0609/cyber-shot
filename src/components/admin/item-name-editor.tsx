import { LanguagesIcon } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useState } from 'react'
import type { PreviewItem } from '@/components/admin/item-card-preview'
import { ItemCardPreview } from '@/components/admin/item-card-preview'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { NameSuggestionInput } from '@/lib/admin/schema'
import { NAME_MAX, TRANSLATED_NAME_MAX } from '@/lib/admin/schema'
import type { Locale } from '@/lib/i18n/routing'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'

const LABELS = { zh: '中文', en: '英文', ja: '日文' } as const

type Translate = (request: { data: NameSuggestionInput }) => Promise<string>
type EditName = (locale: Locale, value: string) => void
type Suggestion =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'ready'; text: string }

function TranslationSuggestion({
  category,
  source,
  target,
  hasTranslation,
  onChange,
  translate,
}: NameSuggestionInput & {
  hasTranslation: boolean
  onChange: EditName
  translate: Translate
}) {
  const [result, setResult] = useState<Suggestion>({ status: 'idle' })
  const generate = useCallback(async () => {
    setResult({ status: 'loading' })
    try {
      const text = await translate({ data: { category, source, target } })
      setResult({ status: 'ready', text })
    } catch {
      setResult({ status: 'error' })
    }
  }, [category, source, target, translate])
  const dismiss = useCallback(() => setResult({ status: 'idle' }), [])
  const apply = useCallback(() => {
    if (result.status === 'ready') {
      onChange(target, result.text)
      dismiss()
    }
  }, [dismiss, onChange, result, target])

  return (
    <div className='mt-2 grid gap-2 border-t pt-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-muted-foreground text-xs wrap-anywhere'>
          中文原名：{source || '未填写'}
        </p>
        {result.status !== 'ready' && (
          <Button
            disabled={!source || result.status === 'loading'}
            onClick={generate}
            size='xs'
            type='button'
            variant='outline'
          >
            <LanguagesIcon aria-hidden='true' />
            {result.status === 'loading' ? '正在翻译…' : '从中文翻译'}
          </Button>
        )}
      </div>
      <div aria-live='polite'>
        {result.status === 'error' && (
          <p className='text-muted-foreground text-xs'>
            暂时无法生成译名，可重试或手动填写。
          </p>
        )}
        {result.status === 'ready' && (
          <div className='bg-background grid gap-2 rounded-xl p-3'>
            <span className='text-muted-foreground text-xs'>
              候选译名 · 尚未采用
            </span>
            <p className='text-sm wrap-anywhere' lang={target}>
              {result.text}
            </p>
            <div className='flex flex-wrap gap-2'>
              <Button onClick={apply} size='xs' type='button'>
                {hasTranslation ? '替换当前译名' : '采用译名'}
              </Button>
              <Button onClick={dismiss} size='xs' type='button' variant='ghost'>
                忽略
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function ItemNameEditor({
  item,
  onChange,
  translate,
}: {
  item: PreviewItem
  onChange: EditName
  translate: Translate
}) {
  const [locale, setLocale] = useState<Locale>('zh')
  const select = useCallback(([next]: unknown[]) => {
    if (next === 'zh' || next === 'en' || next === 'ja') {
      setLocale(next)
    }
  }, [])
  const edit = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      onChange(locale, event.target.value),
    [locale, onChange]
  )
  const value = locale === 'zh' ? item.name : (item.names?.[locale] ?? '')
  const isFallback = locale !== 'zh' && !value.trim()
  return (
    <Card>
      <CardHeader className='flex flex-wrap items-center justify-between gap-3'>
        <CardTitle>列表卡片预览</CardTitle>
        {item.names !== undefined && (
          <ToggleGroup
            aria-label='名称编辑与预览语言'
            onValueChange={select}
            spacing={0}
            value={[locale]}
            variant='outline'
          >
            {(['zh', 'en', 'ja'] as const).map((lang) => (
              <ToggleGroupItem
                className='aria-pressed:bg-primary aria-pressed:text-primary-foreground'
                key={lang}
                value={lang}
              >
                {LABELS[lang]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </CardHeader>
      <CardContent className='grid grid-cols-[minmax(6rem,0.7fr)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6'>
        <ItemCardPreview item={item} locale={locale} />
        <div className='grid min-w-0 gap-2'>
          <Label htmlFor='item-name'>
            {locale === 'zh' ? '中文原名' : `${LABELS[locale]}译名`}
          </Label>
          <Input
            aria-describedby='name-hint'
            id='item-name'
            key={locale}
            lang={LANGUAGE_TAG[locale]}
            maxLength={locale === 'zh' ? NAME_MAX : TRANSLATED_NAME_MAX}
            onChange={edit}
            placeholder={locale === 'zh' ? '输入素材名称' : '选填译名'}
            required={locale === 'zh'}
            value={value}
          />
          <p
            aria-live='polite'
            className='text-muted-foreground text-xs'
            id='name-hint'
          >
            {isFallback
              ? '译名为空，前台显示中文原名。'
              : '输入时预览，保存后生效。'}
          </p>
          {locale !== 'zh' && (
            <TranslationSuggestion
              category={item.category}
              hasTranslation={Boolean(value.trim())}
              key={JSON.stringify([
                item.category,
                locale,
                item.name.trim(),
                value,
              ])}
              onChange={onChange}
              source={item.name.trim()}
              target={locale}
              translate={translate}
            />
          )}
        </div>
      </CardContent>
    </Card>
  )
}
