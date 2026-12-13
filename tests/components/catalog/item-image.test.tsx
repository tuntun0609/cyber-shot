import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { ItemImage } from '@/components/catalog/item-image'

beforeAll(() => {
  GlobalRegistrator.register()
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
})

afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

test('React 接管前后加载失败的图片都回退到各自的原图', async () => {
  const { hydrateRoot } = await import('react-dom/client')
  const first = 'https://img.example.test/first.webp'
  const second = 'https://img.example.test/second.webp'
  const images = (
    <>
      <ItemImage alt='首屏' src={first} />
      <ItemImage alt='下方' src={second} />
    </>
  )
  const host = document.createElement('div')
  host.innerHTML = renderToString(images)
  const [failed, pending] = host.querySelectorAll('img')
  Object.defineProperties(failed, {
    complete: { value: true },
    currentSrc: { value: failed.src },
    naturalWidth: { value: 0 },
  })
  Object.defineProperty(pending, 'complete', { value: false })

  let root: Root
  act(() => {
    root = hydrateRoot(host, images)
  })
  try {
    expect(host.querySelectorAll('img')[0].src).toBe(first)
    expect(host.querySelectorAll('img')[1].src).toContain('/cdn-cgi/image/')
    act(() => {
      pending.dispatchEvent(new Event('error'))
    })
    expect(host.querySelectorAll('img')[1].src).toBe(second)
    expect(host.querySelector('img[srcset]')).toBeNull()
  } finally {
    act(() => root.unmount())
  }
})
