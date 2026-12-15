import { Link } from '@tanstack/react-router'
import { ArrowRightIcon, ArrowUpRightIcon, BookOpenIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ItemDetail } from '@/components/catalog/item-detail'
import { ItemImage } from '@/components/catalog/item-image'
import { Modal } from '@/components/catalog/modal'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { TOOL_LINKS } from '@/components/site/tool-links'
import { Button, buttonVariants } from '@/components/ui/button'
import { blogCategory, localizedPosts } from '@/lib/blog'
import { loadCatalog } from '@/lib/catalog/catalog.functions'
import { isHomeItem } from '@/lib/catalog/home'
import { loadHomePreview } from '@/lib/catalog/home.functions'
import type { HomeItem } from '@/lib/catalog/home-data'
import { gallery } from '@/lib/catalog/home-data'
import { itemName } from '@/lib/catalog/translations'
import type { BrowseCategory, BrowseItemView } from '@/lib/catalog/view'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import * as m from '@/paraglide/messages'
import { HomeGallery } from './home-gallery'
import { HomeIntro } from './home-intro'
import { HomeLibraries, HomeResults } from './home-library'

const [colorTool, promptTool, lensTool] = TOOL_LINKS
const HOME_TOOLS = [promptTool, colorTool, lensTool]

function HomeExtras({ hairCover }: { hairCover?: string }) {
  const posts = localizedPosts(useLocale()).slice(0, 2)
  return (
    <>
      <section className='mt-24 md:mt-28 lg:mt-36'>
        <h2 className='mb-7 text-xl font-semibold tracking-tight md:mb-9 md:text-2xl'>
          {m.site_navigation_creative_tools()}
        </h2>
        <div className='grid gap-x-3 gap-y-6 md:grid-cols-3 lg:gap-x-4'>
          {HOME_TOOLS.map(({ icon: Icon, summary, title, to }) => (
            <Link
              className='bg-card can-hover:hover:bg-muted flex items-center gap-3 rounded-2xl p-4 transition-colors lg:gap-4 lg:rounded-[19px] lg:px-5 lg:py-6'
              key={to}
              to={to}
            >
              <span className='bg-background border-foreground/10 grid size-11 shrink-0 place-items-center rounded-2xl border md:max-lg:hidden'>
                <Icon aria-hidden className='size-5' />
              </span>
              <div>
                <h3 className='font-semibold'>{title}</h3>
                <p className='text-muted-foreground mt-1 text-sm'>{summary}</p>
              </div>
              <ArrowUpRightIcon
                aria-hidden
                className='text-muted-foreground ml-auto size-5 shrink-0'
              />
            </Link>
          ))}
        </div>
      </section>
      <section className='mt-24 md:mt-28 lg:mt-36'>
        <div className='mb-7 flex items-center justify-between md:mb-9'>
          <h2 className='text-xl font-semibold tracking-tight md:text-2xl'>
            {m.blog_cover_studio_notes()}
          </h2>
          <Link
            className='text-muted-foreground hover:text-foreground inline-flex min-h-10 items-center gap-2 text-sm'
            search={{}}
            to='/blog'
          >
            {m.index_view_all_articles()}{' '}
            <ArrowRightIcon aria-hidden className='size-4' />
          </Link>
        </div>
        <ul className='grid gap-9 md:grid-cols-2 md:gap-10'>
          {posts.map((post) => {
            const cover =
              post.cover ??
              (post.slug === 'hairstyle-prompts' ? hairCover : undefined)
            return (
              <li key={post.slug}>
                <Link
                  className='group flex items-center gap-4 lg:gap-5'
                  lang={LANGUAGE_TAG[post.locale]}
                  params={{ slug: post.slug }}
                  to='/blog/$slug'
                >
                  <span
                    className='bg-muted relative grid aspect-4/3 w-25 shrink-0 place-items-center overflow-hidden rounded-2xl lg:w-36'
                    style={{ aspectRatio: post.coverAspectRatio }}
                  >
                    {cover ? (
                      <ItemImage
                        alt=''
                        aspectRatio={post.coverAspectRatio ?? 4 / 3}
                        breakpoints={[160, 320, 480]}
                        className='can-hover:group-hover:scale-105 object-[50%_18%] motion-safe:transition-transform'
                        sizes='144px'
                        src={cover}
                      />
                    ) : (
                      <BookOpenIcon aria-hidden />
                    )}
                  </span>
                  <div>
                    <p className='text-muted-foreground mb-2 flex flex-wrap items-center gap-2 text-xs'>
                      {!!post.category && (
                        <span>{blogCategory(post.category)} ·</span>
                      )}
                      <time dateTime={post.date}>{post.date}</time>
                    </p>
                    <h3 className='text-sm leading-relaxed font-semibold text-balance sm:text-base'>
                      {post.title}
                    </h3>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

function HomePreview({
  selection,
  portraitSrc,
  onDismiss,
}: {
  selection: HomeItem | BrowseItemView
  portraitSrc?: string
  onDismiss: () => void
}) {
  const [item, setItem] = useState<BrowseItemView | null>(
    'promptZh' in selection ? selection : null
  )
  const [failure, setFailure] = useState<'missing' | 'error' | null>(null)
  const retry = useCallback(() => setFailure(null), [])

  useEffect(() => {
    if (failure || 'promptZh' in selection) {
      return
    }
    const { category, id } = selection
    const controller = new AbortController()
    const { signal } = controller
    loadHomePreview({ data: { category, id }, signal })
      .then((result) => {
        if (signal.aborted) {
          return
        }
        if (result) {
          setItem(result)
        } else {
          setFailure('missing')
        }
      })
      .catch(() => {
        if (!signal.aborted) {
          setFailure('error')
        }
      })
    return () => controller.abort()
  }, [selection, failure])

  return (
    <Modal onDismiss={onDismiss} title={itemName(item ?? selection)}>
      {!item && (
        <div
          className='flex min-h-48 items-center justify-center gap-3'
          role='status'
        >
          {failure ? (
            <>
              {failure === 'missing'
                ? m.likes_resource_unavailable()
                : m.home_page_search_failed()}
              <Button onClick={retry} variant='outline'>
                {m.likes_retry()}
              </Button>
            </>
          ) : (
            <span className='animate-pulse'>{itemName(selection)}…</span>
          )}
        </div>
      )}
      {!!item && (
        <ItemDetail item={item} portraitSrc={portraitSrc}>
          <Link
            className={buttonVariants({
              className: 'justify-self-start',
              size: 'lg',
              variant: 'outline',
            })}
            params={{ category: item.category, id: String(item.id) }}
            search={{}}
            to='/$category/$id'
          >
            {m.page_id_view_full_details()} <ArrowRightIcon aria-hidden />
          </Link>
        </ItemDetail>
      )}
    </Modal>
  )
}

export function HomePage({
  counts,
}: {
  counts: Record<BrowseCategory, number> | null
}) {
  const locale = useLocale()
  const [preview, setPreview] = useState<HomeItem | BrowseItemView | null>(null)
  const [query, setQuery] = useState('')
  const [catalog, setCatalog] = useState<BrowseItemView[]>()
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const results = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLFormElement>(null)
  const term = query.trim()

  const updateQuery = useCallback(
    (value: string) => {
      setQuery(value)
      if (value.trim() && !catalog && status !== 'loading') {
        setStatus('loading')
        loadCatalog()
          .then((items) => {
            setCatalog(items.filter(isHomeItem))
            setStatus('idle')
          })
          .catch(() => setStatus('error'))
      }
    },
    [catalog, status]
  )

  const showResults = useCallback(
    (value: string) => {
      if (!value.trim()) {
        search.current?.querySelector('input')?.focus()
        return
      }
      updateQuery(value)
      results.current?.scrollIntoView({ block: 'start' })
      results.current?.focus({ preventScroll: true })
    },
    [updateQuery]
  )

  const retry = useCallback(() => updateQuery(query), [query, updateQuery])
  const dismiss = useCallback(() => setPreview(null), [])
  const clearSearch = useCallback(() => {
    setQuery('')
    search.current?.querySelector('input')?.focus()
  }, [])

  return (
    <>
      <SiteHeader />
      <main className='mx-auto max-w-[1200px] px-4 pb-24 sm:px-6 md:pb-28 lg:pb-36'>
        <section className='pt-16 pb-14 md:py-20 lg:py-24'>
          <HomeIntro
            onChange={updateQuery}
            onSearch={showResults}
            query={query}
            search={search}
          />
          <HomeGallery gallery={gallery} onPreview={setPreview} />
        </section>
        <div className='scroll-mt-20 outline-none' ref={results} tabIndex={-1}>
          {!term && <HomeLibraries counts={counts} onPreview={setPreview} />}
          {!!term && !!catalog && (
            <HomeResults
              items={catalog}
              key={locale + term}
              onClear={clearSearch}
              onPreview={setPreview}
              query={term}
            />
          )}
          {!!term && !catalog && status === 'loading' && (
            <p
              className='text-muted-foreground py-10 text-center'
              role='status'
            >
              {m.home_page_loading()}
            </p>
          )}
          {!!term && status === 'error' && (
            <div
              className='flex items-center justify-center gap-4 py-10'
              role='alert'
            >
              {m.home_page_search_failed()}{' '}
              <Button onClick={retry} variant='outline'>
                {m.likes_retry()}
              </Button>
            </div>
          )}
        </div>
        <HomeExtras
          hairCover={gallery.find((row) => row.item.id === 111)?.imageSrc}
        />
      </main>
      <SiteFooter />
      {!!preview && (
        <HomePreview
          key={preview.id}
          onDismiss={dismiss}
          portraitSrc={
            gallery.find((row) => row.item.id === preview.id)?.imageSrc
          }
          selection={preview}
        />
      )}
    </>
  )
}
