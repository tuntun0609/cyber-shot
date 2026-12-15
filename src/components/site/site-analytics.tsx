import { useRouterState } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { Button } from '@/components/ui/button'
import { measurePage } from '@/lib/analytics'
import { unprefix } from '@/lib/i18n/routing'
import { LEGACY_ANALYTICS_KEY, readMigratedItem } from '@/lib/legacy-storage'
import * as m from '@/paraglide/messages'

const STORAGE_KEY = 'portraitbase:analytics-consent'
const PRIVATE_PATH = /^\/(?:admin|likes|sign-in)(?:\/|$)/iu
type Choice = 'allow' | 'deny'

const PreferencesContext = createContext<{
  choice: Choice | null
  choose: (value: Choice) => void
} | null>(null)

function readChoice(): Choice {
  try {
    const saved = readMigratedItem(
      localStorage,
      STORAGE_KEY,
      LEGACY_ANALYTICS_KEY
    )
    return saved === 'deny' ? 'deny' : 'allow'
  } catch {
    return 'allow'
  }
}

export function AnalyticsPreferences() {
  const preferences = useContext(PreferencesContext)
  const choose = preferences?.choose
  const deny = useCallback(() => choose?.('deny'), [choose])
  const allow = useCallback(() => choose?.('allow'), [choose])
  if (!preferences?.choice) {
    return null
  }
  return (
    <fieldset
      aria-label={m.google_analytics_analytics_preferences()}
      className='flex gap-2'
    >
      <legend className='mb-2 text-sm'>
        {m.google_analytics_analytics()}
        {preferences.choice === 'allow'
          ? m.google_analytics_on()
          : m.google_analytics_off()}
      </legend>
      <Button
        aria-pressed={preferences.choice === 'deny'}
        onClick={deny}
        variant='outline'
      >
        {m.google_analytics_disable_analytics()}
      </Button>
      <Button
        aria-pressed={preferences.choice === 'allow'}
        onClick={allow}
        variant='outline'
      >
        {m.google_analytics_enable_analytics()}
      </Button>
    </fieldset>
  )
}

export function SiteAnalytics({
  children,
  measurementId,
}: {
  children: ReactNode
  measurementId: string | null
}) {
  const [choice, setChoice] = useState<Choice | null>(null)
  const pathname = useRouterState({
    select: ({ location, matches, status }) => {
      const path = new URL(
        (location.maskedLocation ?? location).publicHref,
        'https://app.invalid'
      ).pathname
      if (PRIVATE_PATH.test(unprefix(path))) {
        return null
      }
      if (status === 'pending') {
        return
      }
      const match = matches.at(-1)
      if (match?.status !== 'success' || match.routeId === '__root__') {
        return null
      }
      return path
    },
  })

  useEffect(() => {
    setChoice(readChoice())
    function sync(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) {
        setChoice(readChoice())
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const trackedPath = choice === 'allow' ? pathname : null
  useEffect(() => () => measurePage(measurementId, null), [measurementId])
  useEffect(() => {
    // A pending navigation is not a new page.
    if (trackedPath !== undefined) {
      measurePage(measurementId, trackedPath)
    }
  }, [measurementId, trackedPath])

  function choose(value: Choice) {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // If storage is unavailable, the choice applies to this document only.
    }
    setChoice(value)
  }

  return (
    <PreferencesContext.Provider value={{ choice, choose }}>
      {children}
    </PreferencesContext.Provider>
  )
}
