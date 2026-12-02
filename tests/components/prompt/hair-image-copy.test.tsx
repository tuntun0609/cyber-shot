import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { HairImageCopy } from '@/components/prompt/hair-image-copy'

let client: typeof import('react-dom/client')
let host: HTMLDivElement
let root: Root

beforeAll(async () => {
  GlobalRegistrator.register({ url: 'https://example.test/tools/prompt' })
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  client = await import('react-dom/client')
})
beforeEach(() => {
  host = document.createElement('div')
  root = client.createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  mock.restore()
})
afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

function selectHair(id: number) {
  root.render(
    <HairImageCopy
      item={{
        category: 'hair',
        deprecated: false,
        gender: 'any',
        id,
        imageSrc: `/original/${id}.png`,
        name: `Hair ${id}`,
        promptEn: '',
        promptZh: '',
        tags: [],
        thumbSrc: `/thumb/${id}.png`,
      }}
      key={id}
    />
  )
}

function button() {
  const element = host.querySelector('button')
  if (!element) {
    throw new Error('Missing copy button')
  }
  return element
}

function pngResponse(content: string) {
  return new Response(content, { headers: { 'content-type': 'image/png' } })
}

test('a slow original never holds the clipboard; a click writes the already prepared image', async () => {
  const download = Promise.withResolvers<Response>()
  const fetchImage = spyOn(globalThis, 'fetch').mockReturnValue(
    download.promise
  )
  const write = spyOn(navigator.clipboard, 'write')
  act(() => selectHair(1))
  expect(button().disabled).toBe(true)
  act(() => button().click())
  expect(write).not.toHaveBeenCalled()

  await act(async () => download.resolve(pngResponse('full original')))
  expect(button().disabled).toBe(false)
  expect(write).not.toHaveBeenCalled()
  await act(() => {
    button().click()
    expect(write).toHaveBeenCalledTimes(1)
  })
  const [item] = await navigator.clipboard.read()
  expect(await (await item.getType('image/png')).text()).toBe('full original')
  expect(fetchImage).toHaveBeenCalledTimes(1)
})

test('changing hair cancels the old download; a failed new download can be retried without copying the old image', async () => {
  const oldDownload = Promise.withResolvers<Response>()
  const fetchImage = spyOn(globalThis, 'fetch')
    .mockReturnValueOnce(oldDownload.promise)
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(pngResponse('new original'))
  const write = spyOn(navigator.clipboard, 'write')
  act(() => selectHair(1))
  const oldSignal = fetchImage.mock.calls[0]?.[1]?.signal
  await act(async () => selectHair(2))
  expect(oldSignal?.aborted).toBe(true)
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/original/2.png')
  expect(button().textContent).toContain('重试')

  await act(async () => button().click())
  await act(async () => oldDownload.resolve(pngResponse('old original')))
  expect(write).not.toHaveBeenCalled()
  await act(async () => button().click())
  const [item] = await navigator.clipboard.read()
  expect(await (await item.getType('image/png')).text()).toBe('new original')
  expect(fetchImage.mock.calls.map(([url]) => url)).toEqual([
    '/api/hair-image/1',
    '/api/hair-image/2',
    '/api/hair-image/2',
  ])
})

test('a denied clipboard write can be retried without downloading the original again', async () => {
  const fetchImage = spyOn(globalThis, 'fetch').mockResolvedValue(
    pngResponse('original')
  )
  const permission = Promise.withResolvers<void>()
  const write = spyOn(navigator.clipboard, 'write').mockReturnValueOnce(
    permission.promise
  )
  await act(async () => selectHair(1))
  act(() => button().click())
  expect(button().disabled).toBe(true)
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/original/1.png')

  await act(async () => permission.reject(new DOMException('NotAllowedError')))
  expect(button().disabled).toBe(false)
  await act(async () => button().click())
  expect(write).toHaveBeenCalledTimes(2)
  expect(fetchImage).toHaveBeenCalledTimes(1)
})
