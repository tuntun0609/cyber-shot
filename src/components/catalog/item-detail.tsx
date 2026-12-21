import { Link } from '@tanstack/react-router'
import { DownloadIcon, TriangleAlertIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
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
import { getActionTracker } from '@/lib/analytics'
import { hairLengthOf } from '@/lib/catalog/browse/hair-facets'
import { itemFacetTags } from '@/lib/catalog/browse/search'
import { contentLanguage, itemName } from '@/lib/catalog/translations'
import type { BrowseItemView, ItemView } from '@/lib/catalog/view'
import {
  CATEGORY_LABELS,
  COPY_PROMPT_LABELS,
  catalogTagLabel,
  GENDER_LABELS,
  hairDescription,
  itemImageAlt,
  itemPrompts,
} from '@/lib/catalog/view'
import type { Locale } from '@/lib/i18n/routing'
import { LANGUAGE_NAME, LANGUAGE_TAG } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { CopyButton } from './copy-button'
import { ItemImage } from './item-image'
import { ItemLikeButton } from './item-like-button'
import { observePromptViews } from './prompt-views'

const QUICK_COPY_LABELS = {
  en: m.hair_copy_prompt_en,
  ja: m.hair_copy_prompt_ja,
  zh: m.hair_copy_prompt_zh,
}

type ImageKind = 'photo' | 'skeleton'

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

function DownloadLink({
  href,
  kind,
  label,
}: {
  href: string
  kind: ImageKind
  label: string
}) {
  const trackDownload = useCallback(() => {
    const track = getActionTracker()
    track('reference_download_click', { image_kind: kind })
  }, [kind])
  return (
    <a
      className={buttonVariants({ size: 'lg', variant: 'outline' })}
      download
      href={href}
      onClick={trackDownload}
      rel='noopener'
    >
      <DownloadIcon />
      {label}
    </a>
  )
}

function ImagePanel({
  copyAction,
  item,
  portraitSrc,
}: {
  copyAction: ReactNode
  item: ItemView
  portraitSrc?: string
}) {
  const kind = useSegment<ImageKind | 'portrait'>('photo')
  const portrait = kind.value === 'portrait' ? portraitSrc : undefined
  const aspectRatio = portrait ? 4 / 5 : (item.imageAspectRatio ?? 4 / 5)
  const reference =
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
          alt={
            kind.value === 'portrait'
              ? `${itemName(item)} · ${m.case_gallery_result()}`
              : itemImageAlt(item, kind.value)
          }
          aspectRatio={aspectRatio}
          fit='contain'
          priority
          sizes='(min-width: 768px) 36rem, 94vw'
          src={portrait ?? reference}
        />
      </div>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        {item.skeletonSrc || portraitSrc ? (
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
            {item.skeletonSrc ? (
              <ToggleGroupItem value='skeleton'>
                {m.item_detail_skeleton()}
              </ToggleGroupItem>
            ) : null}
            {portraitSrc ? (
              <ToggleGroupItem value='portrait'>
                {m.case_gallery_result()}
              </ToggleGroupItem>
            ) : null}
          </ToggleGroup>
        ) : null}
        <div
          className={cn(
            'flex flex-wrap gap-2',
            copyAction &&
              'max-sm:w-full max-sm:*:h-11 max-sm:*:grow max-sm:*:px-2'
          )}
        >
          {copyAction}
          {portrait ? null : (
            <>
              <DownloadLink
                href={item.imageSrc}
                kind='photo'
                label={m.item_detail_download_original()}
              />
              {item.skeletonSrc ? (
                <DownloadLink
                  href={item.skeletonSrc}
                  kind='skeleton'
                  label={m.item_detail_download_skeleton()}
                />
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function PromptCard({
  item,
  lang,
  prompts,
}: {
  item: ItemView
  lang: ReturnType<typeof useSegment<Locale>>
  prompts: ReturnType<typeof itemPrompts>
}) {
  const { options, selected } = prompts

  return (
    <Card aria-labelledby='prompt-heading' role='region'>
      <CardHeader className='flex flex-wrap items-center justify-between gap-2'>
        <CardTitle id='prompt-heading'>
          {item.category === 'hair' ? (
            <h2>{m.hair_detail_prompt()}</h2>
          ) : (
            m.case_gallery_prompt()
          )}
        </CardTitle>
        <CardAction>
          <ToggleGroup
            aria-label={m.item_detail_prompt_language()}
            onValueChange={lang.onValueChange}
            spacing={0}
            value={[selected.locale]}
            variant='outline'
          >
            {options.map((option) => (
              <ToggleGroupItem
                key={option.locale}
                lang={LANGUAGE_TAG[option.locale]}
                value={option.locale}
              >
                {LANGUAGE_NAME[option.locale]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className='grid gap-2'>
        {lang.value !== selected.locale && (
          <p className='text-muted-foreground text-sm'>
            {m.catalog_prompt_japanese_unavailable()}
          </p>
        )}
        <p
          className={cn(
            'leading-relaxed',
            selected.locale === 'en' ? 'text-[15px]' : 'text-base'
          )}
          data-prompt-text=''
          lang={LANGUAGE_TAG[selected.locale]}
        >
          {selected.text}
        </p>
      </CardContent>
      <CardFooter className='flex-wrap gap-2'>
        <CopyButton
          key={selected.locale}
          label={COPY_PROMPT_LABELS[selected.locale]()}
          position='prompt'
          promptSource='catalog_detail'
          size='lg'
          text={selected.text}
          variant='default'
        />
        <CopyButton
          label={m.item_detail_copy_chinese_and_english()}
          position='bilingual'
          promptSource='catalog_detail'
          size='lg'
          text={`${item.promptEn}\n${item.promptZh}`}
        />
      </CardFooter>
    </Card>
  )
}

interface ItemDetailProps {
  children?: ReactNode
  item: BrowseItemView
  portraitSrc?: string
}

export function ItemDetail(props: ItemDetailProps) {
  const locale = useLocale()
  return (
    <DetailContent
      key={`${props.item.id}:${locale}`}
      locale={locale}
      {...props}
    />
  )
}

function DetailContent({
  children,
  item,
  portraitSrc,
  locale,
}: ItemDetailProps & { locale: Locale }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => observePromptViews(root.current, 'catalog_detail'), [])
  const promptLanguage = useSegment(locale)
  const prompts = itemPrompts(item, promptLanguage.value)
  const { selected } = prompts
  const tags = itemFacetTags(item)
  const description = hairDescription(item, locale)
  return (
    <div
      className='grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8'
      ref={root}
    >
      <ImagePanel
        copyAction={
          item.category === 'hair' ? (
            <CopyButton
              className='pointer-coarse:h-11'
              key={selected.locale}
              label={QUICK_COPY_LABELS[selected.locale]()}
              position='image'
              promptSource='catalog_detail'
              size='lg'
              text={selected.text}
              variant='default'
            />
          ) : null
        }
        item={item}
        portraitSrc={portraitSrc}
      />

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

        {tags.length > 0 ? (
          <ul
            aria-label={m.catalog_browser_tags()}
            className='flex flex-wrap gap-2'
          >
            {tags.map((tag) => {
              const entry = item.tagEntries?.find(({ zh }) => zh === tag)
              const isLength = item.category === 'hair' && hairLengthOf(tag)
              const lang = isLength
                ? LANGUAGE_TAG[locale]
                : contentLanguage(entry, locale)
              return (
                <li key={tag}>
                  <Badge
                    className='h-8 px-3 text-sm'
                    lang={lang}
                    render={
                      <Link
                        rel='nofollow'
                        search={{ t: entry ? `id:${entry.id}` : tag }}
                        to={item.category === 'pose' ? '/pose' : '/hair'}
                      />
                    }
                    title={
                      locale !== 'zh' && lang === 'zh-CN'
                        ? m.original()
                        : undefined
                    }
                    variant='outline'
                  >
                    {catalogTagLabel(item.category, tag, entry, locale)}
                  </Badge>
                </li>
              )
            })}
          </ul>
        ) : null}

        <PromptCard item={item} lang={promptLanguage} prompts={prompts} />
        {description && (
          <p
            className='leading-relaxed wrap-anywhere whitespace-pre-line'
            lang={LANGUAGE_TAG[locale]}
          >
            {description}
          </p>
        )}
        {children}
      </div>
    </div>
  )
}
