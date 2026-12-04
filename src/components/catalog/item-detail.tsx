import { Link } from '@tanstack/react-router'
import { DownloadIcon, TriangleAlertIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCallback, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { contentLanguage, itemName, tagName } from '@/lib/catalog/translations'
import type { BrowseItemView, ItemView } from '@/lib/catalog/view'
import {
  CATEGORY_LABELS,
  GENDER_LABELS,
  itemImageAlt,
} from '@/lib/catalog/view'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import { CopyButton } from './copy-button'
import { ItemImage } from './item-image'
import { ItemLikeButton } from './item-like-button'

type ImageKind = 'photo' | 'skeleton'
type PromptLang = 'zh' | 'en'

const PROMPT_LANG_LABELS: Record<PromptLang, string> = {
  en: 'English',
  zh: '中文',
}

// 单选分段控件：忽略取消选中，保证总有一项选中
function useSegment<T extends string>(initial: T) {
  const [value, setValue] = useState<T>(initial)
  const onValueChange = useCallback((next: unknown[]) => {
    const [first] = next
    if (typeof first === 'string') {
      setValue(first as T)
    }
  }, [])
  return { onValueChange, value }
}

function DownloadLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      className={buttonVariants({ size: 'lg', variant: 'outline' })}
      download
      href={href}
      rel='noopener'
    >
      <DownloadIcon />
      {label}
    </a>
  )
}

function ImagePanel({ item }: { item: ItemView }) {
  const kind = useSegment<ImageKind>('photo')
  const aspectRatio = item.imageAspectRatio ?? 4 / 5
  const src =
    kind.value === 'skeleton' && item.skeletonSrc
      ? item.skeletonSrc
      : item.imageSrc

  return (
    <div className='grid content-start gap-3'>
      <div
        className='bg-muted relative overflow-hidden rounded-2xl'
        style={{ aspectRatio }}
      >
        <ItemImage
          alt={itemImageAlt(item, kind.value)}
          aspectRatio={aspectRatio}
          fit='contain'
          priority
          sizes='(min-width: 768px) 36rem, 94vw'
          src={src}
        />
      </div>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        {item.skeletonSrc ? (
          <ToggleGroup
            aria-label={m.item_detail_preview_image()}
            onValueChange={kind.onValueChange}
            spacing={0}
            value={[kind.value]}
            variant='outline'
          >
            <ToggleGroupItem value='photo'>
              {m.item_detail_original()}
            </ToggleGroupItem>
            <ToggleGroupItem value='skeleton'>
              {m.item_detail_skeleton()}
            </ToggleGroupItem>
          </ToggleGroup>
        ) : null}
        <div className='flex flex-wrap gap-2'>
          <DownloadLink
            href={item.imageSrc}
            label={m.item_detail_download_original()}
          />
          {item.skeletonSrc ? (
            <DownloadLink
              href={item.skeletonSrc}
              label={m.item_detail_download_skeleton()}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}

function PromptCard({ item }: { item: ItemView }) {
  const lang = useSegment<PromptLang>(getLocale() === 'zh' ? 'zh' : 'en')
  const text = lang.value === 'zh' ? item.promptZh : item.promptEn

  return (
    <Card aria-labelledby='prompt-heading' role='region'>
      <CardHeader>
        <CardTitle id='prompt-heading'>{m.case_gallery_prompt()}</CardTitle>
        <CardAction>
          <ToggleGroup
            aria-label={m.item_detail_prompt_language()}
            onValueChange={lang.onValueChange}
            spacing={0}
            value={[lang.value]}
            variant='outline'
          >
            {(['zh', 'en'] as const).map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {PROMPT_LANG_LABELS[value]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p
          className={cn(
            'leading-relaxed',
            lang.value === 'en' ? 'text-[15px]' : 'text-base'
          )}
          lang={lang.value === 'en' ? 'en' : 'zh-CN'}
        >
          {text}
        </p>
      </CardContent>
      <CardFooter className='flex-wrap gap-2'>
        <CopyButton
          label={m.item_detail_copy({
            v0: String(PROMPT_LANG_LABELS[lang.value]),
          })}
          size='lg'
          text={text}
          variant='default'
        />
        <CopyButton
          label={m.item_detail_copy_chinese_and_english()}
          size='lg'
          text={`${item.promptEn}\n${item.promptZh}`}
        />
      </CardFooter>
    </Card>
  )
}

export function ItemDetail({
  children,
  item,
}: {
  children?: ReactNode
  item: BrowseItemView
}) {
  const locale = useLocale()
  return (
    <div className='grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8'>
      <ImagePanel item={item} />

      <div className='grid content-start gap-5'>
        {item.deprecated ? (
          <div
            className='bg-destructive/10 text-destructive flex items-start gap-3 rounded-2xl px-4 py-3 text-sm'
            role='status'
          >
            <TriangleAlertIcon className='mt-0.5 size-4 shrink-0' />
            {m.item_detail_this_resource_is_no_longer_listed_this_pag()}
          </div>
        ) : null}

        <div className='grid gap-1.5'>
          <p className='text-muted-foreground text-xs tracking-wide'>
            {CATEGORY_LABELS[item.category]} / #{item.id}
          </p>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h1
              className='text-3xl font-semibold tracking-tight text-balance'
              lang={contentLanguage(item.names, locale)}
            >
              {itemName(item)}
            </h1>
            {locale !== 'zh' && !item.names?.[locale] && (
              <Badge variant='outline'>{m.original()}</Badge>
            )}
            {item.deprecated ? null : <ItemLikeButton item={item} />}
          </div>
          <p className='text-muted-foreground text-sm'>
            {m.item_detail_for()}
            {GENDER_LABELS[item.gender]}
          </p>
        </div>

        {item.tags.length > 0 ? (
          <ul
            aria-label={m.catalog_browser_tags()}
            className='flex flex-wrap gap-2'
          >
            {item.tagEntries?.map((tag) => (
              <li key={tag.id}>
                <Badge
                  className='h-8 px-3 text-sm'
                  lang={contentLanguage(tag, locale)}
                  render={
                    <Link
                      search={{ t: `id:${tag.id}` }}
                      to={item.category === 'pose' ? '/pose' : '/hair'}
                    />
                  }
                  title={
                    locale !== 'zh' && !tag[locale] ? m.original() : undefined
                  }
                  variant='outline'
                >
                  {tagName(tag)}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}

        <PromptCard item={item} />
        {children}
      </div>
    </div>
  )
}
