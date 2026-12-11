import { SignInButton, useAuth } from '@clerk/tanstack-react-start'
import { createFileRoute, Link } from '@tanstack/react-router'
import { HeartIcon, ImageOffIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ItemImage } from '@/components/catalog/item-image'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { Button, buttonVariants } from '@/components/ui/button'
import { loadMyLikes, saveItemLike } from '@/lib/catalog/likes/likes.functions'
import { itemName } from '@/lib/catalog/translations'
import { CATEGORY_LABELS } from '@/lib/catalog/view'
import { localizedPath } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import { pageTitle } from '@/lib/site'
import * as m from '@/paraglide/messages'

export const Route = createFileRoute('/likes')({
  component: LikesPage,
  head: () => ({
    meta: [
      { title: pageTitle(m.site_navigation_my_likes()) },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
})

type MyLikes = Awaited<ReturnType<typeof loadMyLikes>>

function UnavailableLike({
  id,
  onRemove,
}: {
  id: number
  onRemove: (id: number) => void
}) {
  const [busy, setBusy] = useState(false)
  const remove = useCallback(async () => {
    setBusy(true)
    try {
      await saveItemLike({ data: { itemId: id, liked: false } })
      onRemove(id)
    } catch {
      toast.error(m.likes_could_not_remove_try_again())
    } finally {
      setBusy(false)
    }
  }, [id, onRemove])
  return (
    <div className='text-muted-foreground flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-4 text-center'>
      <ImageOffIcon aria-hidden className='size-6' />
      <span className='text-sm'>{m.likes_resource_unavailable()}</span>
      <Button disabled={busy} onClick={remove} size='sm' variant='outline'>
        {m.likes_remove()}
      </Button>
    </div>
  )
}

function LikesList() {
  const [entries, setEntries] = useState<MyLikes | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async (signal?: AbortSignal) => {
    setFailed(false)
    try {
      const rows = await loadMyLikes({ signal })
      if (!signal?.aborted) {
        setEntries(rows)
      }
    } catch {
      if (!signal?.aborted) {
        setFailed(true)
      }
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])
  const retry = useCallback(() => load(), [load])
  const remove = useCallback((id: number) => {
    setEntries(
      (previous) => previous?.filter((entry) => entry.id !== id) ?? null
    )
  }, [])

  if (failed) {
    return (
      <div className='flex items-center gap-3' role='alert'>
        {m.likes_could_not_load_your_likes()}
        <Button onClick={retry} variant='outline'>
          {m.likes_retry()}
        </Button>
      </div>
    )
  }
  if (!entries) {
    return (
      <p className='text-muted-foreground' role='status'>
        {m.likes_loading_your_likes()}
      </p>
    )
  }
  if (!entries.length) {
    return (
      <div className='grid justify-items-center gap-3 rounded-2xl border border-dashed px-4 py-16 text-center'>
        <HeartIcon aria-hidden className='text-muted-foreground size-7' />
        <h2 className='text-lg font-semibold'>{m.likes_no_likes_yet()}</h2>
        <p className='text-muted-foreground text-sm'>
          {m.likes_tap_the_heart_in_a_preview_or_on_a_resourc()}
        </p>
        <div className='mt-2 flex gap-2'>
          <Link className={buttonVariants({ variant: 'outline' })} to='/hair'>
            {m.likes_explore_hairstyles()}
          </Link>
          <Link className={buttonVariants({ variant: 'outline' })} to='/pose'>
            {m.likes_explore_poses()}
          </Link>
        </div>
      </div>
    )
  }
  return (
    <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'>
      {entries.map(({ id, item }) => (
        <li className='min-w-0' key={id}>
          {item ? (
            <Link
              className='bg-card ring-foreground/8 can-hover:hover:ring-foreground/20 block h-full overflow-hidden rounded-2xl ring-1'
              params={{ category: item.category, id: String(id) }}
              to='/$category/$id'
            >
              <div className='bg-muted relative aspect-4/5'>
                <ItemImage
                  alt=''
                  aspectRatio={4 / 5}
                  fit='contain'
                  sizes='(min-width: 1024px) 14rem, (min-width: 640px) 33vw, 50vw'
                  src={item.thumbSrc}
                />
              </div>
              <div className='space-y-1 p-3'>
                <p className='text-muted-foreground text-xs'>
                  {CATEGORY_LABELS[item.category]}
                </p>
                <p className='truncate text-sm font-medium'>{itemName(item)}</p>
              </div>
            </Link>
          ) : (
            <UnavailableLike id={id} onRemove={remove} />
          )}
        </li>
      ))}
    </ul>
  )
}

function LikesPage() {
  const returnTo = localizedPath('/likes', useLocale())
  const { isLoaded, userId } = useAuth()
  return (
    <>
      <SiteHeader />
      <main className='mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:px-6 sm:py-12'>
        <header className='space-y-2'>
          <h1 className='text-3xl font-semibold tracking-tight'>
            {m.site_navigation_my_likes()}
          </h1>
          <p className='text-muted-foreground text-sm'>
            {m.likes_private_to_you_most_recent_first()}
          </p>
        </header>
        {userId ? <LikesList key={userId} /> : null}
        {isLoaded && !userId ? (
          <div className='grid justify-items-start gap-3'>
            <p>{m.likes_sign_in_to_view_your_liked_resources()}</p>
            <SignInButton
              forceRedirectUrl={returnTo}
              mode='modal'
              signUpForceRedirectUrl={returnTo}
            >
              <Button>{m.site_header_sign_in()}</Button>
            </SignInButton>
          </div>
        ) : null}
      </main>
      <SiteFooter />
    </>
  )
}
