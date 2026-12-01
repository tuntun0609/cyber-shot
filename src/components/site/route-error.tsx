import {
  useHydrated,
  useLocation,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { buttonVariants } from '@/components/ui/button'

const ERROR_GRACE_MS = 350

export function RouteError() {
  const hydrated = useHydrated()
  const pending = useRouterState({ select: (state) => state.isLoading })
  // Omit the fragment so retry is a document request, not an in-page jump.
  const retryHref = useLocation({
    select: (location) =>
      (location.maskedLocation ?? location).publicHref.split('#', 1)[0],
  })
  // A server-rendered failure must remain actionable even without JavaScript.
  const [showError, setShowError] = useState(!hydrated)
  useEffect(() => {
    if (showError || pending) {
      return
    }
    const timer = window.setTimeout(() => setShowError(true), ERROR_GRACE_MS)
    return () => window.clearTimeout(timer)
  }, [pending, showError])

  return (
    <section className='mx-auto grid w-full max-w-6xl justify-items-start gap-4 px-4 py-10 sm:px-6 sm:py-16'>
      {pending || !showError ? (
        <p
          className='text-muted-foreground flex items-center gap-2 text-sm'
          role='status'
        >
          <span
            aria-hidden='true'
            className='size-2 rounded-full bg-current motion-safe:animate-pulse'
          />
          正在打开页面…
        </p>
      ) : (
        <>
          <div role='alert'>
            <h1 className='text-2xl font-semibold tracking-tight'>
              暂时无法打开这个页面
            </h1>
          </div>
          <div className='flex flex-wrap gap-2'>
            <a className={buttonVariants()} href={retryHref}>
              重新加载
            </a>
            <a className={buttonVariants({ variant: 'outline' })} href='/'>
              返回首页
            </a>
          </div>
        </>
      )}
    </section>
  )
}
