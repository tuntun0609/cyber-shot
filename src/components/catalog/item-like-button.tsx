import { useAuth, useClerk } from '@clerk/tanstack-react-start'
import { useLocation, useRouter } from '@tanstack/react-router'
import { HeartIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { restoreLikedItem } from '@/lib/catalog/item-link'
import {
  beginLikeIntent,
  clearLikeIntent,
  readLikeIntent,
} from '@/lib/catalog/like-intent'
import { loadItemLike, saveItemLike } from '@/lib/catalog/likes.functions'
import { validateCatalogSearch } from '@/lib/catalog/search'
import type { BrowseItemView } from '@/lib/catalog/view'

type LikeItem = Pick<BrowseItemView, 'id' | 'category' | 'likeCount'>
type LikeState = Awaited<ReturnType<typeof loadItemLike>>

function LikeLabel({ liked, likeCount }: LikeState) {
  return (
    <>
      <HeartIcon aria-hidden className={liked ? 'fill-current' : undefined} />
      {liked ? '已喜欢' : '喜欢'}
      <span className='tabular-nums'>
        {likeCount}
        <span className='sr-only'>人喜欢</span>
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
      toast.error('未能更新喜欢状态，请重试')
    } finally {
      setBusy(false)
    }
  }, [busy, id, refreshCounts, state])

  if (failed) {
    return (
      <Button onClick={retry} variant='outline'>
        喜欢状态加载失败，重试
      </Button>
    )
  }
  return (
    <Button
      aria-label={`喜欢素材，${state?.likeCount ?? likeCount}人喜欢`}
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
  const signIn = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const { location } = router.state
      const dialog = event.currentTarget.closest<HTMLElement>('[role="dialog"]')
      try {
        const returnTo = beginLikeIntent(
          item,
          location.maskedLocation
            ? validateCatalogSearch(location.search)
            : null
        )
        clerk.openSignIn({
          forceRedirectUrl: returnTo,
          signUpForceRedirectUrl: returnTo,
          withSignUp: true,
          ...(dialog ? { getContainer: () => dialog } : {}),
        })
      } catch {
        toast.error('无法保存登录前的操作，请先从导航栏登录再点喜欢')
      }
    },
    [clerk, item, router]
  )

  return isLoaded && userId ? (
    <MemberLikeButton
      {...item}
      key={`${userId}:${item.id}:${attempt}`}
      retry={retry}
    />
  ) : (
    <Button
      aria-label={`登录后喜欢素材，${item.likeCount}人喜欢`}
      disabled={!isLoaded}
      onClick={signIn}
      variant='outline'
    >
      <LikeLabel likeCount={item.likeCount} liked={false} />
    </Button>
  )
}
