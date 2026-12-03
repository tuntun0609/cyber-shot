import { Link, useRouterState } from '@tanstack/react-router'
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
const PRIVATE_PATH = /^\/(?:admin|sign-in)(?:\/|$)/iu
type Choice = 'allow' | 'deny'
type Consent = Choice | 'undecided' | 'loading'

const ConsentContext = createContext<{
  choice: Consent
  choose: (value: Choice) => void
} | null>(null)

function readChoice(): Consent {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'allow' || value === 'deny' ? value : 'undecided'
  } catch {
    return 'undecided'
  }
}

export function AnalyticsPreferences() {
  const consent = useContext(ConsentContext)
  const choose = consent?.choose
  const deny = useCallback(() => choose?.('deny'), [choose])
  const allow = useCallback(() => choose?.('allow'), [choose])
  if (!consent || consent.choice === 'loading') {
    return null
  }
  return (
    <fieldset aria-label='访问统计偏好' className='flex gap-2'>
      {consent.choice !== 'undecided' && (
        <legend className='mb-2 text-sm'>
          当前选择：{consent.choice === 'allow' ? '允许统计' : '不允许统计'}
        </legend>
      )}
      <Button
        aria-pressed={consent.choice === 'deny'}
        onClick={deny}
        variant='outline'
      >
        不允许统计
      </Button>
      <Button
        aria-pressed={consent.choice === 'allow'}
        onClick={allow}
        variant='outline'
      >
        允许统计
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
  const [choice, setChoice] = useState<Consent>('loading')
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
    // A pending navigation is not a new page (or a withdrawal of consent).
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
    <ConsentContext.Provider value={{ choice, choose }}>
      {children}
      {choice === 'undecided' && pathname && pathname !== '/privacy' && (
        <aside
          aria-label='访问统计'
          className='bg-background text-foreground fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-lg'
        >
          <div className='text-sm'>
            <p className='font-medium'>
              允许本站使用 Google Analytics 统计页面访问吗？
            </p>
            <p className='text-muted-foreground'>
              拒绝不影响使用。你可以随时在
              <Link className='underline' hash='privacy-storage' to='/privacy'>
                隐私政策
              </Link>
              中更改。
            </p>
          </div>
          <AnalyticsPreferences />
        </aside>
      )}
    </ConsentContext.Provider>
  )
}
