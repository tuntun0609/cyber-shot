import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act, useCallback, useState } from 'react'
import type { PreviewItem } from '@/components/admin/item-card-preview'
import { ItemNameEditor } from '@/components/admin/item-name-editor'
import type { Locale } from '@/lib/i18n/routing'

beforeAll(() => {
  GlobalRegistrator.register()
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
})
afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

function Editor() {
  const [item, setItem] = useState<PreviewItem>({
    category: 'hair',
    gender: 'any',
    name: '齐下巴短发',
    names: { en: 'Bob' },
    tags: ['日常', '内扣', '下巴'],
    tagEntries: [{ id: 1, zh: '下巴', ja: 'あご丈' }],
  })
  const edit = useCallback(
    (lang: Locale, text: string) =>
      setItem((draft) =>
        lang === 'zh'
          ? { ...draft, name: text }
          : { ...draft, names: { ...draft.names, [lang]: text } }
      ),
    []
  )
  return <ItemNameEditor item={item} onChange={edit} />
}

test('切换预览语言保留草稿，清空译名后按字段回退中文', async () => {
  const { createRoot } = await import('react-dom/client')
  const host = document.createElement('div')
  const root = createRoot(host)
  const select = (lang: string) => {
    const button = [...host.querySelectorAll('button')].find(
      (el) => el.textContent === lang
    )
    if (!button) {
      throw new Error(`找不到${lang}开关`)
    }
    act(() => button.click())
  }
  const field = () => {
    const input = host.querySelector('input')
    if (!input) {
      throw new Error('找不到名称输入框')
    }
    return input
  }
  const edit = (text: string) =>
    act(() => {
      const input = field()
      Reflect.set(HTMLInputElement.prototype, 'value', text, input)
      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    })
  const caption = () => host.querySelector('figcaption')
  try {
    act(() => root.render(<Editor />))
    select('日文')
    expect(field().value).toBe('')
    expect(caption()?.textContent).toContain('齐下巴短发')
    expect(caption()?.textContent).toContain('あご丈 · 内扣')
    edit('あごラインボブ')
    expect(caption()?.textContent).toContain('あごラインボブ')
    select('英文')
    expect(field().value).toBe('Bob')
    select('日文')
    expect(field().value).toBe('あごラインボブ')
    edit('  ')
    expect(caption()?.querySelector('[lang="zh-CN"]')?.textContent).toBe(
      '齐下巴短发'
    )
    expect(host.querySelector('#name-hint')?.textContent).toContain(
      '前台显示中文原名'
    )
  } finally {
    act(() => root.unmount())
  }
})
