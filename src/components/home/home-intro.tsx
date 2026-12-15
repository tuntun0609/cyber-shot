import { ArrowRightIcon, CheckIcon, SearchIcon } from 'lucide-react'
import type { FormEvent, MouseEvent, RefObject, SyntheticEvent } from 'react'
import { useCallback, useState } from 'react'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import { SearchInput } from '@/components/ui/search-input'
import { homeSuggestions, homeTitlePhotos } from '@/lib/catalog/home'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { galleryImageSizes, libraryImageSizes } from './home-image-sizes'

const titleSize = {
  en: 'text-[min(7.7vw,40px)] md:text-[min(3.95vw,48px)]',
  ja: 'text-[min(6.85vw,40px)] md:text-[min(3.4vw,42px)]',
  zh: 'text-[min(8.5vw,40px)] md:text-[min(4.8vw,58px)]',
}

function TitlePhotos({
  photos,
}: {
  photos: ReturnType<typeof homeTitlePhotos>
}) {
  return (
    <span
      aria-hidden
      className='group isolate mx-[0.28em] inline-flex h-[1.35em] shrink-0 items-center -space-x-[0.26em]'
    >
      {photos.map(({ imageSrc, id, pose }) => (
        <span
          className={cn(
            'border-background relative h-[1.19em] w-[0.91em] rotate-2 overflow-hidden rounded-[0.18em] border-[0.052em] shadow-xs motion-safe:transition-transform motion-safe:duration-200',
            'first:translate-y-[0.04em] first:-rotate-12 last:translate-y-[0.04em] last:rotate-12 only:rotate-0 nth-2:z-10',
            'can-hover:motion-safe:group-hover:first:-translate-x-[0.08em] can-hover:motion-safe:group-hover:first:-rotate-[17deg] can-hover:motion-safe:group-hover:last:translate-x-[0.08em] can-hover:motion-safe:group-hover:last:rotate-[17deg]',
            pose ? 'ring-foreground/10 bg-white ring-1' : 'bg-muted'
          )}
          key={id}
        >
          <ItemImage
            {...(pose ? libraryImageSizes : galleryImageSizes)}
            alt=''
            aspectRatio={3 / 4}
            className={
              pose ? 'brightness-[0.625] contrast-[4]' : 'object-[50%_18%]'
            }
            fit={pose ? 'contain' : 'cover'}
            src={imageSrc}
          />
        </span>
      ))}
    </span>
  )
}

export function HomeIntro({
  onChange,
  onSearch,
  query,
  search,
}: {
  onChange: (value: string) => void
  onSearch: (value: string) => void
  query: string
  search: RefObject<HTMLFormElement | null>
}) {
  const locale = useLocale()
  const [preview, setPreview] = useState<string | null>(null)
  const term = query.trim()
  const photos = homeTitlePhotos(preview ?? term, locale)
  const [subject, library] = m.home_page_title({ photos: '|' }).split('|')
  const showPreview = useCallback(
    (event: SyntheticEvent<HTMLButtonElement>) => {
      setPreview(event.currentTarget.value)
    },
    []
  )
  const clearPreview = useCallback(() => setPreview(null), [])
  const submit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      onSearch(query)
    },
    [onSearch, query]
  )
  const suggest = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      setPreview(null)
      onSearch(event.currentTarget.value)
    },
    [onSearch]
  )

  return (
    <div className='grid items-center gap-x-[6%] gap-y-8 pb-3 text-center md:grid-cols-2 md:pb-4 md:text-left lg:pb-6'>
      <div>
        <h1
          aria-label={subject + library}
          className={cn(
            'flex items-center justify-center leading-[1.16] font-semibold tracking-[-0.052em] whitespace-nowrap md:justify-start',
            titleSize[locale]
          )}
        >
          {subject}
          {photos.length > 0 && <TitlePhotos photos={photos} />}
          {library}
        </h1>
        <p className='text-muted-foreground mt-5 text-sm leading-relaxed tracking-tight text-balance max-[375px]:text-xs md:mt-6 md:text-[clamp(14px,1.35vw,17px)] lg:mt-7'>
          {m.home_page_description()}
        </p>
        <ul className='mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs font-medium max-[375px]:gap-x-2 md:mt-5 md:justify-start lg:mt-6 lg:gap-x-8 lg:text-sm'>
          {[
            m.home_page_free(),
            m.home_page_no_login(),
            m.home_page_reusable(),
          ].map((label) => (
            <li
              className='flex items-center gap-1 whitespace-nowrap'
              key={label}
            >
              <CheckIcon aria-hidden className='size-4' />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className='@container min-w-0 md:translate-y-2'>
        <form
          className='bg-muted/70 focus-within:border-foreground focus-within:bg-background focus-within:ring-foreground/10 flex h-12 items-center gap-2 rounded-full border border-transparent pr-1 pl-4 transition-[background-color,border-color,box-shadow] focus-within:ring-3 md:h-14 md:pr-1.5 md:pl-5'
          onSubmit={submit}
          ref={search}
        >
          <SearchIcon
            aria-hidden
            className='text-muted-foreground size-5 shrink-0'
            strokeWidth={1.6}
          />
          <SearchInput
            aria-label={m.catalog_browser_search_resources()}
            className='h-full border-0 bg-transparent px-1 placeholder:text-sm focus-visible:ring-0 max-[375px]:placeholder:text-xs md:text-base lg:placeholder:text-base'
            clearOnEscape
            onSearch={onChange}
            placeholder={m.home_page_search()}
            value={query}
          />
          <Button
            aria-label={m.catalog_browser_search_resources()}
            className='size-9 md:size-10'
            size='icon'
            type='submit'
          >
            <ArrowRightIcon className='size-5' />
          </Button>
        </form>
        <div className='mt-4 flex flex-wrap items-center justify-center gap-1.5 md:mt-5 md:ml-1 md:justify-start lg:gap-2 @max-[310px]:gap-1'>
          <span
            className={cn(
              'text-muted-foreground mr-1 text-xs lg:text-sm',
              locale === 'zh' ? '@max-[325px]:hidden' : '@max-[380px]:hidden'
            )}
          >
            {m.home_page_try()}
          </span>
          {homeSuggestions(locale).map((word) => (
            <Button
              aria-pressed={term === word}
              className='text-secondary-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground relative h-7 px-2.5 text-xs after:absolute after:inset-x-0 after:-inset-y-2 lg:h-8 lg:px-3.5 lg:text-sm @max-[360px]:px-2 @max-[310px]:px-1.5'
              key={word}
              onBlur={clearPreview}
              onClick={suggest}
              onFocus={showPreview}
              onMouseEnter={showPreview}
              onMouseLeave={clearPreview}
              size='sm'
              value={word}
              variant='outline'
            >
              {word}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
