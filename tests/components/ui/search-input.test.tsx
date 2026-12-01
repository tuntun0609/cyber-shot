import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  mock,
  test,
} from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { SearchInput } from '@/components/ui/search-input'

let client: typeof import('react-dom/client')
let host: HTMLDivElement
let root: Root

beforeAll(async () => {
  GlobalRegistrator.register()
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  // React DOM detects browser event support when the client module loads.
  client = await import('react-dom/client')
})
beforeEach(() => {
  host = document.createElement('div')
  root = client.createRoot(host)
})
afterEach(() => act(() => root.unmount()))
afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

function render(
  value: string,
  onSearch: (query: string) => void | Promise<void>
) {
  act(() =>
    root.render(<SearchInput clearOnEscape onSearch={onSearch} value={value} />)
  )
  const input = host.querySelector('input')
  if (!input) {
    throw new Error('Missing search input')
  }
  return input
}

function dispatch(input: HTMLInputElement, event: Event, value?: string) {
  act(() => {
    if (value !== undefined) {
      // A browser edit changes the DOM value without invoking React's setter.
      Reflect.set(HTMLInputElement.prototype, 'value', value, input)
    }
    input.dispatchEvent(event)
  })
}

const edit = (input: HTMLInputElement, value: string) =>
  dispatch(input, new InputEvent('input', { bubbles: true }), value)
const compose = (
  input: HTMLInputElement,
  phase: 'start' | 'end',
  value?: string
) =>
  dispatch(
    input,
    new CompositionEvent(`composition${phase}`, { bubbles: true }),
    value
  )
const pressEscape = (input: HTMLInputElement, options?: KeyboardEventInit) =>
  dispatch(
    input,
    new KeyboardEvent('keydown', { bubbles: true, key: 'Escape', ...options })
  )

const finishNavigation = (route: PromiseWithResolvers<void>) =>
  act(() => {
    route.resolve()
    return route.promise
  })

test.each(['before', 'after'])(
  'commits Chinese once with final input %s compositionend',
  async (order) => {
    const route = Promise.withResolvers<void>()
    const search = mock(() => route.promise)
    const input = render('短', search)

    compose(input, 'start')
    edit(input, '短f')
    edit(input, '短fa')
    expect(input.value).toBe('短fa')
    expect(search).not.toHaveBeenCalled()

    if (order === 'before') {
      edit(input, '短发')
    }
    compose(input, 'end', '短发')
    if (order === 'after') {
      edit(input, '短发')
    }
    expect(input.value).toBe('短发')
    expect(search.mock.calls).toEqual([['短发']])
    render('短发', search)
    await finishNavigation(route)
    expect(input.value).toBe('短发')
  }
)

test('Escape cancels a candidate without clearing the existing search', async () => {
  const route = Promise.withResolvers<void>()
  const search = mock(() => route.promise)
  const input = render('卷', search)
  compose(input, 'start')
  edit(input, '卷fa')
  pressEscape(input)
  compose(input, 'end', '卷')
  pressEscape(input, { keyCode: 229 })
  expect(search).not.toHaveBeenCalled()
  expect(input.value).toBe('卷')

  pressEscape(input)
  render('', search)
  await finishNavigation(route)
  expect(search.mock.calls).toEqual([['']])
  expect(input.value).toBe('')
})

test('late route updates do not replace newer typing or a new composition', async () => {
  const first = Promise.withResolvers<void>()
  const second = Promise.withResolvers<void>()
  const search = mock((value: string) =>
    value === 'b' ? first.promise : second.promise
  )
  const input = render('', search)
  edit(input, 'b')
  edit(input, 'bob')
  expect(search.mock.calls).toEqual([['b'], ['bob']])

  render('b', search)
  await finishNavigation(first)
  expect(input.value).toBe('bob')

  compose(input, 'start')
  edit(input, 'bobtou')
  render('bob', search)
  await finishNavigation(second)
  expect(input.value).toBe('bobtou')
  compose(input, 'end', 'bob')

  render('齐肩', search)
  expect(input.value).toBe('齐肩')
  render('', search)
  expect(input.value).toBe('')
})
