import type { ChangeEvent } from 'react'
import { useCallback, useState } from 'react'
import type { PreviewItem } from '@/components/admin/item-card-preview'
import { ItemCardPreview } from '@/components/admin/item-card-preview'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { NAME_MAX, TRANSLATED_NAME_MAX } from '@/lib/admin/schema'
import type { Locale } from '@/lib/i18n/routing'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'

const LABELS = { zh: '中文', en: '英文', ja: '日文' } as const

export function ItemNameEditor({
  item,
  onChange,
}: {
  item: PreviewItem
  onChange: (locale: Locale, value: string) => void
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
            <p className='text-muted-foreground mt-2 border-t pt-3 text-xs wrap-anywhere'>
              中文原名：{item.name.trim() || '未填写'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
