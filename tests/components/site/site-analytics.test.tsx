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
  SiteAnalytics,
} from '@/components/site/site-analytics'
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
  const routes = ['/hair', '/admin', '/likes', '/sign-in', '/privacy'].map(
    (path) => createRoute({ getParentRoute: () => base, path })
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
          <SiteAnalytics measurementId={id}>
            <section>
              <AnalyticsPreferences />
            </section>
          </SiteAnalytics>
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
  const script = document.querySelector<HTMLScriptElement>(
    'script[src="https://cloud.umami.is/script.js"]'
  )
  expect(script?.defer).toBe(true)
  expect(script?.dataset.websiteId).toBe('4a08ecd8-c571-49c3-9aae-c0b328a1562b')
  expect(script?.dataset.domains).toBe('portraitbase.cc')
  expect(script?.dataset.autoTrack).toBe('false')
  const views: object[] = []
  window.umami = {
    track: (build) => {
      views.push(build({ url: '/hair?q=private', referrer: '/sign-in' }))
    },
  }
  script?.dispatchEvent(new Event('load'))
  expect(views).toEqual([
    { url: 'https://example.test/hair', referrer: '', title: '' },
  ])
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
  await navigate('/sign-in')
  expect(views).toHaveLength(1)
  await navigate('/privacy')
  click('关闭统计')
  expect(localStorage.getItem('portraitbase:analytics-consent')).toBe('deny')
  await navigate('/hair')
  act(() => root.render(null))
  renderAnalytics()
  expect(window[`ga-disable-${id}`]).toBe(true)
  getActionTracker()('copy_reference_image')
  await navigate('/privacy')
  expect(views).toHaveLength(2)
  click('开启统计')
  expect(localStorage.getItem('portraitbase:analytics-consent')).toBe('allow')
  expect(window[`ga-disable-${id}`]).toBe(false)
  expect(document.scripts).toHaveLength(2)
  expect(views).toHaveLength(3)
  expect(views.at(-1)).toEqual({
    url: 'https://example.test/privacy',
    referrer: '',
    title: '',
  })
  window.umami = undefined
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

test('Umami works without GA and respects opt-out during script loading', () => {
  act(() => root.render(null))
  const track = mock((build: (defaults: object) => object) => build({}))
  measurePage(null, '/zh/hair')
  measurePage(null, null)
  window.umami = { track }
  document
    .querySelector('script[data-website-id]')
    ?.dispatchEvent(new Event('load'))
  expect(track).not.toHaveBeenCalled()
  measurePage(null, '/zh/pose')
  measurePage(null, '/zh/pose')
  measurePage(null, '/zh/blog')
  expect(track).toHaveBeenCalledTimes(2)
  expect(track.mock.results.at(-1)?.value).toEqual({
    url: 'https://example.test/zh/blog',
    referrer: 'https://example.test/zh/pose',
    title: '',
  })
  measurePage(null, null)
  window.umami = undefined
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
        <SiteAnalytics measurementId='G-TEST'>
          <AnalyticsPreferences />
        </SiteAnalytics>
      </RouterContextProvider>
    )
  )
  expect(window['ga-disable-G-TEST']).toBe(true)
  expect(gtag).not.toHaveBeenCalled()
  expect(localStorage.getItem('portraitbase:analytics-consent')).toBe('deny')
  expect(localStorage.getItem('cyber-shot:analytics-consent')).toBe('deny')
  localStorage.clear()
})

test('Umami separates copy failures from successes and ignores stale or unmeasured actions', async () => {
  act(() => root.render(null))
  const id = 'G-TEST'
  const path = '/en/tools/prompt'
  window.history.replaceState(null, '', `${path}?q=private#result`)
  const gtag = mock((...args: unknown[]) => args)
  window.gtag = gtag
  const events: object[] = []
  window.umami = {
    track: (build) => {
      const payload = build({ url: window.location.href })
      if ('name' in payload) {
        events.push(payload)
      }
    },
  }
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
    expect(events).toEqual([
      {
        name: 'copy_prompt_failed',
        data: { copy_source: 'prompt_tool' },
        url: 'https://example.test/en/tools/prompt',
        referrer: '',
        title: '',
      },
      {
        name: 'copy_prompt',
        data: { copy_source: 'prompt_tool' },
        url: 'https://example.test/en/tools/prompt',
        referrer: '',
        title: '',
      },
    ])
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
    window.umami = undefined
    write.mockRestore()
    measurePage(id, null)
  }
})

test('Umami buffers current page actions and counts each recommendation once per view', () => {
  const path = '/ja/hair/91'
  window.history.replaceState(null, '', path)
  const data = { source_id: 91, target_id: 67, position: 1 }
  const events: object[] = []
  const load = () => {
    window.umami = {
      track: (build) => {
        const payload = build({})
        if ('name' in payload) {
          events.push(payload)
        }
      },
    }
    document
      .querySelector('script[data-website-id]')
      ?.dispatchEvent(new Event('load'))
  }
  try {
    measurePage(null, path)
    const track = getActionTracker()
    track('similar_hair_impression', data)
    track('similar_hair_impression', data)
    load()
    track('similar_hair_click', data)
    track('reference_download_click', { image_kind: 'skeleton' })
    measurePage(null, null)
    track('similar_hair_click', data)
    getActionTracker()('reference_download_click', { image_kind: 'photo' })
    measurePage(null, path)
    getActionTracker()('similar_hair_impression', data)
    expect(events).toMatchObject([
      { name: 'similar_hair_impression', data },
      { name: 'similar_hair_click', data },
      { name: 'reference_download_click', data: { image_kind: 'skeleton' } },
      { name: 'similar_hair_impression', data },
    ])
    window.umami = undefined
    getActionTracker()('similar_hair_click', data)
    measurePage(null, null)
    measurePage(null, '/en')
    load()
    expect(events).toHaveLength(4)
  } finally {
    measurePage(null, null)
    window.umami = undefined
  }
})

test('Umami counts visible prompts and buttons once per page and source, respecting opt-out', () => {
  const path = '/zh/hair/27'
  window.history.replaceState(null, '', path)
  const events: object[] = []
  window.umami = {
    track: (build) => {
      const payload = build({})
      if ('name' in payload) {
        events.push(payload)
      }
    },
  }
  const detail = { copy_source: 'catalog_detail' } as const
  const card = { copy_source: 'catalog_card' } as const
  try {
    measurePage(null, path)
    const track = getActionTracker()
    track('copy_button_view', detail)
    track('copy_button_view', detail)
    track('prompt_view', detail)
    track('prompt_view', detail)
    track('copy_button_view', card)
    track('copy_button_view', card)
    measurePage(null, null)
    getActionTracker()('copy_button_view', card)
    measurePage(null, path)
    track('prompt_view', detail)
    getActionTracker()('prompt_view', detail)
    expect(events).toMatchObject([
      { name: 'copy_button_view', data: detail },
      { name: 'prompt_view', data: detail },
      { name: 'copy_button_view', data: card },
      { name: 'prompt_view', data: detail },
    ])
  } finally {
    measurePage(null, null)
    window.umami = undefined
  }
})
