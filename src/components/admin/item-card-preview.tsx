import { ImageIcon } from 'lucide-react'
import { CardThumbnail } from '@/components/catalog/card-thumbnail'
import { Badge } from '@/components/ui/badge'
import { contentLanguage, translated } from '@/lib/catalog/translations'
import type { ItemView } from '@/lib/catalog/view'
import { itemCardTagLine } from '@/lib/catalog/view'
import type { Locale } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'

export type PreviewItem = Pick<
  ItemView,
  | 'category'
  | 'gender'
  | 'name'
  | 'names'
  | 'tags'
  | 'tagEntries'
  | 'thumbAspectRatio'
> & { thumbSrc?: string }

export function ItemCardPreview({
  item,
  locale,
}: {
  item: PreviewItem
  locale: Locale
}) {
  const name = translated(item.name.trim(), item.names, locale)
  const tagLine = itemCardTagLine(item, locale)
  return (
    <figure
      aria-label='素材卡片预览'
      className='bg-card text-card-foreground ring-foreground/8 dark:ring-foreground/10 w-full max-w-44 overflow-hidden rounded-[min(var(--radius-4xl),24px)] ring-1'
    >
      <div className='relative'>
        <CardThumbnail
          alt={name || '素材预览'}
          fallback={
            <div className='text-muted-foreground flex size-full flex-col items-center justify-center gap-1'>
              <ImageIcon className='size-5' />
              <span className='text-[10px]'>暂无图片</span>
            </div>
          }
          item={item}
          sizes='176px'
        />
        {item.category !== 'hair' && item.gender === 'male' && (
          <Badge
            className='bg-background/90 absolute top-2 left-2'
            lang={locale}
            variant='secondary'
          >
            {m.catalog_browser_men({}, { locale })}
          </Badge>
        )}
      </div>
      <figcaption className='grid gap-1 p-3'>
        <div
          className='truncate text-sm font-medium'
          lang={contentLanguage(item.names, locale)}
          title={name}
        >
          {name || '未命名素材'}
        </div>
        <p
          className='text-muted-foreground min-h-4 truncate text-xs'
          lang={locale}
          title={tagLine}
        >
          {tagLine}
        </p>
      </figcaption>
    </figure>
  )
}
