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

const STORAGE_KEY = 'cyber-shot:analytics-consent'
const PRIVATE_PATH = /^\/(?:admin|likes|sign-in)(?:\/|$)/iu
type Choice = 'allow' | 'deny'

const PreferencesContext = createContext<{
  choice: Choice | null
  choose: (value: Choice) => void
} | null>(null)

function readChoice(): Choice {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'deny' ? 'deny' : 'allow'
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
    <fieldset aria-label='访问统计偏好' className='flex gap-2'>
      <legend className='mb-2 text-sm'>
        访问统计：{preferences.choice === 'allow' ? '已开启' : '已关闭'}
      </legend>
      <Button
        aria-pressed={preferences.choice === 'deny'}
        onClick={deny}
        variant='outline'
      >
        关闭统计
      </Button>
      <Button
        aria-pressed={preferences.choice === 'allow'}
        onClick={allow}
        variant='outline'
      >
        开启统计
      </Button>
    </fieldset>
  )
}

export function GoogleAnalytics({
  children,
  measurementId,
}: {
  children: ReactNode
  measurementId: string
}) {
  const [choice, setChoice] = useState<Choice | null>(null)
  const pathname = useRouterState({
    select: ({ location, matches, status }) => {
      if (PRIVATE_PATH.test(location.pathname)) {
        return null
      }
      if (status === 'pending') {
        return
      }
      const match = matches.at(-1)
      if (match?.status !== 'success' || match.routeId === '__root__') {
        return null
      }
      return location.maskedLocation?.pathname ?? location.pathname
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
