import { expect, spyOn, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act } from 'react'
import { PhotoPrompt } from '@/components/blog/photo-prompt'

test('图下的提示词默认收起，展开后可复制全文，独立提示词直接显示', async () => {
  GlobalRegistrator.register()
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const { createRoot } = await import('react-dom/client')
  const host = document.createElement('div')
  const root = createRoot(host)
  const write = spyOn(navigator.clipboard, 'writeText')
  try {
    act(() =>
      root.render(
        <>
          <PhotoPrompt
            alt='海边回头'
            base='白衬衫'
            caption='日系胶片'
            image='/blog/portrait-styles/01-sea-breeze.webp'
            prompt='回头看'
          />
          <PhotoPrompt prompt='窗边的光' />
        </>
      )
    )
    expect(host.querySelector('figure img')?.getAttribute('alt')).toBe(
      '海边回头'
    )
    expect(host.querySelectorAll('details')).toHaveLength(1)
    const details = host.querySelector('details')
    expect(details?.open).toBe(false)
    expect(details?.querySelector('summary')?.textContent).toContain('日系胶片')
    if (details) {
      details.open = true
    }
    expect(details?.querySelector('p')?.textContent).toBe('白衬衫\n回头看')
    await act(async () => {
      for (const button of host.querySelectorAll('button')) {
        button.click()
      }
      await Promise.resolve()
    })
    expect(write.mock.calls).toEqual([['白衬衫\n回头看'], ['窗边的光']])
  } finally {
    write.mockRestore()
    act(() => root.unmount())
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
    await GlobalRegistrator.unregister()
  }
})
