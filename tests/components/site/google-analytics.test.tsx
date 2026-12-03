import { afterAll, beforeAll, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from '@tanstack/react-router'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import {
  AnalyticsPreferences,
  GoogleAnalytics,
} from '@/components/site/google-analytics'

let root: Root
let host: HTMLDivElement

beforeAll(async () => {
  GlobalRegistrator.register({
    settings: {
      disableJavaScriptFileLoading: true,
      handleDisabledFileLoadingAsSuccess: true,
    },
    url: 'https://example.test/',
  })
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const { createRoot } = await import('react-dom/client')
  host = document.createElement('div')
  root = createRoot(host)
})

afterAll(async () => {
  act(() => root.unmount())
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

test('only consenting public page changes reach GA, without search terms', async () => {
  const id = 'G-TEST'
  const gtag = mock((...args: unknown[]) => args)
  window.gtag = gtag
  const history = createMemoryHistory({ initialEntries: ['/hair?q=private'] })
  const base = createRootRoute()
  const routes = ['/hair', '/admin', '/privacy'].map((path) =>
    createRoute({ getParentRoute: () => base, path })
  )
  const router = createRouter({
    history,
    isServer: false,
    routeTree: base.addChildren(routes),
  })
  await router.load()
  act(() =>
    root.render(
      <RouterContextProvider router={router}>
        <GoogleAnalytics measurementId={id}>
          <section>
            <AnalyticsPreferences />
          </section>
        </GoogleAnalytics>
      </RouterContextProvider>
    )
  )
  async function navigate(path: string) {
    await act(async () => {
      history.push(path)
      await router.load()
    })
  }
  function click(scope: string, text: string) {
    const buttons = host.querySelectorAll<HTMLButtonElement>(`${scope} button`)
    const button = Array.from(buttons).find(
      (entry) => entry.textContent === text
    )
    if (!button) {
      throw new Error(`Missing button: ${text}`)
    }
    act(() => button.click())
  }

  expect(document.scripts).toHaveLength(0)
  click('aside', '不允许统计')
  expect(gtag).not.toHaveBeenCalled()
  await navigate('/privacy')
  click('section', '允许统计')
  await navigate('/hair?q=private#fragment')
  await navigate('/hair?q=changed')
  await navigate('/admin')
  expect(window[`ga-disable-${id}`]).toBe(true)
  await navigate('/privacy')
  click('section', '不允许统计')
  await navigate('/hair')
  expect(window[`ga-disable-${id}`]).toBe(true)
  expect(document.scripts).toHaveLength(1)
  expect(
    gtag.mock.calls
      .filter(([command]) => command === 'event')
      .map(([, , fields]) => fields)
  ).toEqual([
    {
      page_location: 'https://example.test/privacy',
      page_referrer: '',
      page_title: '',
    },
    {
      page_location: 'https://example.test/hair',
      page_referrer: 'https://example.test/privacy',
      page_title: '',
    },
    {
      page_location: 'https://example.test/privacy',
      page_referrer: '',
      page_title: '',
    },
  ])
})
