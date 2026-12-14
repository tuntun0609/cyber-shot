import { afterAll, beforeAll, expect, mock, spyOn, test } from 'bun:test'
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
import { CopyButton } from '@/components/catalog/copy-button'
import {
  AnalyticsPreferences,
  GoogleAnalytics,
} from '@/components/site/google-analytics'
import { getActionTracker, measurePage } from '@/lib/analytics'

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

test('public pages are measured by default, without a prompt or search terms, unless opted out', async () => {
  const id = 'G-TEST'
  const gtag = mock((...args: unknown[]) => args)
  window.gtag = gtag
  const history = createMemoryHistory({ initialEntries: ['/hair?q=private'] })
  const base = createRootRoute()
  const routes = ['/hair', '/admin', '/likes', '/privacy'].map((path) =>
    createRoute({ getParentRoute: () => base, path })
  )
  const router = createRouter({
    history,
    isServer: false,
    routeTree: base.addChildren(routes),
  })
  await router.load()
  function renderAnalytics() {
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
  }
  renderAnalytics()
  async function navigate(path: string) {
    await act(async () => {
      window.history.replaceState(null, '', path)
      history.push(path)
      await router.load()
    })
  }
  function click(text: string) {
    const buttons = host.querySelectorAll<HTMLButtonElement>('section button')
    const button = Array.from(buttons).find(
      (entry) => entry.textContent === text
    )
    if (!button) {
      throw new Error(`Missing button: ${text}`)
    }
    act(() => button.click())
  }

  expect(host.querySelector('aside')).toBeNull()
  expect(document.scripts).toHaveLength(1)
  const init = gtag.mock.calls.findIndex(([command]) => command === 'js')
  expect(init).toBeGreaterThan(0)
  expect(gtag.mock.calls.slice(0, init)).toContainEqual([
    'set',
    'send_page_view',
    false,
  ])
  expect(gtag.mock.calls).toContainEqual([
    'config',
    id,
    expect.objectContaining({ send_page_view: false }),
  ])
  expect(
    gtag.mock.calls.filter(([, name]) => name === 'page_view')
  ).toHaveLength(1)
  await navigate('/hair?q=private#fragment')
  await navigate('/hair?q=changed')
  await navigate('/admin')
  expect(window[`ga-disable-${id}`]).toBe(true)
  getActionTracker()('copy_reference_image')
  await navigate('/likes')
  expect(window[`ga-disable-${id}`]).toBe(true)
  await navigate('/privacy')
  click('关闭统计')
  expect(localStorage.getItem('portraitbase:analytics-consent')).toBe('deny')
  await navigate('/hair')
  act(() => root.render(null))
  renderAnalytics()
  expect(window[`ga-disable-${id}`]).toBe(true)
  getActionTracker()('copy_reference_image')
  await navigate('/privacy')
  click('开启统计')
  expect(localStorage.getItem('portraitbase:analytics-consent')).toBe('allow')
  expect(window[`ga-disable-${id}`]).toBe(false)
  expect(document.scripts).toHaveLength(1)
  expect(
    gtag.mock.calls
      .filter(([command]) => command === 'event')
      .map(([, , fields]) => fields)
  ).toEqual([
    {
      page_location: 'https://example.test/hair',
      page_referrer: '',
      page_title: '',
    },
    {
      page_location: 'https://example.test/privacy',
      page_referrer: '',
      page_title: '',
    },
    {
      page_location: 'https://example.test/privacy',
      page_referrer: '',
      page_title: '',
    },
  ])
})

test('旧版选择关闭统计的用户在升级后不会上报访问', async () => {
  act(() => root.render(null))
  localStorage.clear()
  localStorage.setItem('cyber-shot:analytics-consent', 'deny')
  const gtag = mock((...args: unknown[]) => args)
  window.gtag = gtag
  const base = createRootRoute()
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ['/privacy'] }),
    isServer: false,
    routeTree: base.addChildren([
      createRoute({ getParentRoute: () => base, path: '/privacy' }),
    ]),
  })
  await router.load()
  act(() =>
    root.render(
      <RouterContextProvider router={router}>
        <GoogleAnalytics measurementId='G-TEST'>
          <AnalyticsPreferences />
        </GoogleAnalytics>
      </RouterContextProvider>
    )
  )
  expect(window['ga-disable-G-TEST']).toBe(true)
  expect(gtag).not.toHaveBeenCalled()
  expect(localStorage.getItem('portraitbase:analytics-consent')).toBe('deny')
  expect(localStorage.getItem('cyber-shot:analytics-consent')).toBe('deny')
  localStorage.clear()
})

test('only a successful prompt copy on the same measured visit sends an event', async () => {
  act(() => root.render(null))
  const id = 'G-TEST'
  const path = '/en/tools/prompt'
  window.history.replaceState(null, '', `${path}?q=private#result`)
  const gtag = mock((...args: unknown[]) => args)
  window.gtag = gtag
  const write = spyOn(navigator.clipboard, 'writeText')
  act(() =>
    root.render(
      <CopyButton
        label='Copy'
        promptSource='prompt_tool'
        text='private draft'
      />
    )
  )
  const button = host.querySelector('button')
  if (!button) {
    throw new Error('Missing copy button')
  }
  try {
    await act(async () => button.click())
    expect(gtag).not.toHaveBeenCalled()
    measurePage(id, path)
    write.mockRejectedValueOnce(new Error('Permission denied'))
    await act(async () => button.click())
    const permission = Promise.withResolvers<void>()
    write.mockReturnValueOnce(permission.promise)
    act(() => button.click())
    measurePage(id, null)
    measurePage(id, path)
    await act(async () => permission.resolve())
    await act(async () => button.click())
    expect(
      gtag.mock.calls.filter(([, name]) => name === 'copy_prompt')
    ).toEqual([
      [
        'event',
        'copy_prompt',
        {
          copy_source: 'prompt_tool',
          page_location: `https://example.test${path}`,
        },
      ],
    ])
  } finally {
    write.mockRestore()
    measurePage(id, null)
  }
})
