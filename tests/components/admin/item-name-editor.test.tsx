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
import type { ComponentProps } from 'react'
import { act, useCallback, useState } from 'react'
import type { Root } from 'react-dom/client'
import type { PreviewItem } from '@/components/admin/item-card-preview'
import { ItemNameEditor } from '@/components/admin/item-name-editor'
import type { Locale } from '@/lib/i18n/routing'

type Translate = ComponentProps<typeof ItemNameEditor>['translate']
let host: HTMLDivElement
let root: Root
let client: typeof import('react-dom/client')
beforeAll(async () => {
  GlobalRegistrator.register()
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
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

function Editor({ translate }: { translate: Translate }) {
  const [item, setItem] = useState<PreviewItem>({
    category: 'hair',
    gender: 'any',
    name: '齐下巴短发',
    names: { en: 'Bob' },
    tags: ['中分', '内扣', '下巴'],
    tagEntries: [
      { id: 1, zh: '下巴', ja: 'あご丈' },
      { id: 2, zh: '中分', ja: 'センターパート' },
    ],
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
  return <ItemNameEditor item={item} onChange={edit} translate={translate} />
}

function button(label: string) {
  const element = [...host.querySelectorAll('button')].find(
    (el) => el.textContent === label
  )
  if (!element) {
    throw new Error(`找不到按钮：${label}`)
  }
  return element
}
const select = (label: string) => act(() => button(label).click())
function field() {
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

test('切换预览语言保留草稿，清空译名后按字段回退中文，不触发翻译', () => {
  const translate = mock<Translate>()
  act(() => root.render(<Editor translate={translate} />))
  select('日文')
  expect(field().value).toBe('')
  expect(caption()?.textContent).toContain('齐下巴短发')
  expect(caption()?.textContent).toContain('ショート · センターパート · 内扣')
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
  expect(translate).not.toHaveBeenCalled()
})

test('按需翻译未保存的中文原名，候选在明确采用前不替换人工译名', async () => {
  const translate = mock<Translate>().mockResolvedValue('Short bob')
  act(() => root.render(<Editor translate={translate} />))
  edit('  短波波头  ')
  select('英文')
  await act(async () => button('从中文翻译').click())
  expect(translate.mock.calls).toEqual([
    [{ data: { category: 'hair', source: '短波波头', target: 'en' } }],
  ])
  expect(host.textContent).toContain('Short bob')
  expect(field().value).toBe('Bob')
  expect(caption()?.textContent).not.toContain('Short bob')
  select('替换当前译名')
  expect(field().value).toBe('Short bob')
  expect(caption()?.textContent).toContain('Short bob')
})

test('迟到的翻译不影响切换语言或手动修改后的草稿', async () => {
  const ja = Promise.withResolvers<string>()
  const en = Promise.withResolvers<string>()
  const translate = mock<Translate>()
    .mockReturnValueOnce(ja.promise)
    .mockReturnValueOnce(en.promise)
  act(() => root.render(<Editor translate={translate} />))
  select('日文')
  select('从中文翻译')
  expect(button('正在翻译…').disabled).toBe(true)
  select('英文')
  select('从中文翻译')
  await act(async () => ja.resolve('過去の候補'))
  expect(host.textContent).not.toContain('過去の候補')
  edit('Edited by hand')
  await act(async () => en.resolve('Stale candidate'))
  expect(host.textContent).not.toContain('Stale candidate')
  expect(field().value).toBe('Edited by hand')
})

test('空中文名时不请求；失败可重试，忽略候选不会填写译名', async () => {
  const translate = mock<Translate>()
    .mockRejectedValueOnce(new Error('quota exceeded'))
    .mockResolvedValueOnce('ボブ')
  act(() => root.render(<Editor translate={translate} />))
  edit(' ')
  select('日文')
  expect(button('从中文翻译').disabled).toBe(true)
  select('中文')
  edit('波波头')
  select('日文')
  await act(async () => button('从中文翻译').click())
  expect(host.textContent).toContain('可重试或手动填写')
  expect(field().value).toBe('')
  await act(async () => button('从中文翻译').click())
  expect(host.textContent).toContain('ボブ')
  select('忽略')
  expect(field().value).toBe('')
  expect(host.textContent).not.toContain('ボブ')
})
