import { useAuth, useClerk } from '@clerk/tanstack-react-start'
import { useLocation, useRouter } from '@tanstack/react-router'
import { HeartIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { restoreLikedItem } from '@/lib/catalog/browse/item-link'
import { validateCatalogSearch } from '@/lib/catalog/browse/search'
import {
  beginLikeIntent,
  clearLikeIntent,
  readLikeIntent,
} from '@/lib/catalog/likes/like-intent'
import { loadItemLike, saveItemLike } from '@/lib/catalog/likes/likes.functions'
import type { BrowseItemView } from '@/lib/catalog/view'
import * as m from '@/paraglide/messages'

type LikeItem = Pick<BrowseItemView, 'id' | 'category' | 'likeCount'>
type LikeState = Awaited<ReturnType<typeof loadItemLike>>

function LikeLabel({ liked, likeCount }: LikeState) {
  return (
    <>
      <HeartIcon aria-hidden className={liked ? 'fill-current' : undefined} />
      {liked ? m.item_like_button_liked() : m.item_like_button_like()}
      <span className='tabular-nums'>
        {likeCount}
        <span className='sr-only'>{m.catalog_browser_likes()}</span>
      </span>
    </>
  )
}

function MemberLikeButton({
  category,
  id,
  likeCount,
  retry,
}: LikeItem & { retry: () => void }) {
  const router = useRouter()
  const hash = useLocation({
    select: (location) => (location.maskedLocation ?? location).hash,
  })
  const [state, setState] = useState<LikeState | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const refreshCounts = useCallback(
    () =>
      router.invalidate({
        filter: (match) =>
          match.routeId === '/_catalog' ||
          match.routeId === '/$category/$id' ||
          match.routeId === '/_catalog/catalog-modal/$category/$id',
      }),
    [router]
  )

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const intent = readLikeIntent(hash, id)
    async function load() {
      try {
        setFailed(false)
        const result = intent
          ? await saveItemLike({ data: { itemId: id, liked: true }, signal })
          : await loadItemLike({ data: id, signal })
        if (signal.aborted) {
          return
        }
        setState(result)
        if (intent) {
          clearLikeIntent()
          await restoreLikedItem(router, { category, id }, intent.previewSearch)
          await refreshCounts()
        }
      } catch {
        if (!signal.aborted) {
          setFailed(true)
        }
      }
    }
    load()
    return () => controller.abort()
  }, [category, hash, id, refreshCounts, router])

  const toggle = useCallback(async () => {
    if (!state || busy) {
      return
    }
    setBusy(true)
    try {
      setState(
        await saveItemLike({ data: { itemId: id, liked: !state.liked } })
      )
      await refreshCounts()
    } catch {
      toast.error(m.item_like_button_could_not_update_your_like_try_again())
    } finally {
      setBusy(false)
    }
  }, [busy, id, refreshCounts, state])

  if (failed) {
    return (
      <Button onClick={retry} variant='outline'>
        {m.item_like_button_could_not_load_likes_retry()}
      </Button>
    )
  }
  return (
    <Button
      aria-label={m.item_like_button_like_resource_likes({
        v0: String(state?.likeCount ?? likeCount),
      })}
      aria-pressed={state?.liked ?? false}
      disabled={busy || !state}
      onClick={toggle}
      variant={state?.liked ? 'secondary' : 'outline'}
    >
      <LikeLabel {...(state ?? { liked: false, likeCount })} />
    </Button>
  )
}

export function ItemLikeButton({ item }: { item: LikeItem }) {
  const { isLoaded, userId } = useAuth()
  const clerk = useClerk()
  const router = useRouter()
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const signIn = useCallback(() => {
    const { location } = router.state
    try {
      const returnTo = beginLikeIntent(
        item,
        location.maskedLocation ? validateCatalogSearch(location.search) : null
      )
      clerk.openSignIn({
        forceRedirectUrl: returnTo,
        signUpForceRedirectUrl: returnTo,
        withSignUp: true,
      })
    } catch {
      toast.error(
        m.item_like_button_could_not_save_your_action_sign_in_from_th()
      )
    }
  }, [clerk, item, router])

  return isLoaded && userId ? (
    <MemberLikeButton
      {...item}
      key={`${userId}:${item.id}:${attempt}`}
      retry={retry}
    />
  ) : (
    <Button
      aria-label={m.item_like_button_sign_in_to_like_this_resource_likes({
        v0: String(item.likeCount),
      })}
      disabled={!isLoaded}
      onClick={signIn}
      variant='outline'
    >
      <LikeLabel likeCount={item.likeCount} liked={false} />
    </Button>
  )
}
