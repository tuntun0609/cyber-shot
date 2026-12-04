import {
  useHydrated,
  useLocation,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { localizedPath } from '@/lib/i18n/routing'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'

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
    <section className='flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center'>
      {pending || !showError ? (
        <p
          className='text-muted-foreground flex items-center gap-2 text-sm'
          role='status'
        >
          <span
            aria-hidden='true'
            className='size-2 rounded-full bg-current motion-safe:animate-pulse'
          />
          {m.route_error_opening_page()}
        </p>
      ) : (
        <>
          <div role='alert'>
            <h1 className='text-2xl font-semibold tracking-tight'>
              {m.route_error_this_page_is_temporarily_unavailable()}
            </h1>
          </div>
          <div className='flex flex-wrap justify-center gap-2'>
            <a className={buttonVariants()} href={retryHref}>
              {m.route_error_reload()}
            </a>
            <a
              className={buttonVariants({ variant: 'outline' })}
              href={localizedPath('/', getLocale())}
            >
              {m.route_error_back_to_home()}
            </a>
          </div>
        </>
      )}
    </section>
  )
}
