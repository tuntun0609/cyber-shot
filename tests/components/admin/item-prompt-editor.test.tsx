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
import { act, createRef } from 'react'
import type { Root } from 'react-dom/client'
import type {
  PromptDraft,
  PromptEditorHandle,
} from '@/components/admin/item-prompt-editor'
import { ItemPromptEditor } from '@/components/admin/item-prompt-editor'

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
  document.body.append(host)
  root = client.createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})
afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

function setup(initial: PromptDraft) {
  const ref = createRef<PromptEditorHandle>()
  let values = initial
  const writes = mock((key: keyof PromptDraft, text: string) => {
    values = { ...values, [key]: text }
    render()
  })
  function render() {
    root.render(
      <ItemPromptEditor onChange={writes} ref={ref} values={values} />
    )
  }
  act(render)
  return { ref, writes }
}

function select(text: string) {
  const button = [...host.querySelectorAll('button')].find(
    (el) => el.textContent === text
  )
  if (!button) {
    throw new Error(`找不到按钮：${text}`)
  }
  act(() => button.click())
}
function field() {
  const input = host.querySelector('textarea')
  if (!input) {
    throw new Error('找不到提示词编辑框')
  }
  return input
}
function edit(value: string) {
  act(() => {
    const input = field()
    Reflect.set(HTMLTextAreaElement.prototype, 'value', value, input)
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
  })
}

test('翻译时读取最新中文草稿，跨语言保留未保存修改，浏览已有日译不触发写入', () => {
  const { writes } = setup({
    promptZh: '短发',
    promptEn: 'short hair',
    promptJa: 'ショート',
  })
  select('日文')
  expect(field().value).toBe('ショート')
  select('编辑原文')
  expect(document.activeElement).toBe(field())
  expect(host.querySelector('aside')).toBeNull()
  expect(writes).not.toHaveBeenCalled()
  edit('齐肩短发')
  select('英文')
  expect(host.querySelector('aside p')?.textContent).toBe('齐肩短发')
  edit('shoulder-length hair')
  select('日文')
  expect(host.querySelector('aside p')?.textContent).toBe('齐肩短发')
  edit('')
  select('英文')
  expect(field().value).toBe('shoulder-length hair')
  select('日文')
  expect(field().value).toBe('')
  expect(writes.mock.calls).toEqual([
    ['promptZh', '齐肩短发'],
    ['promptEn', 'shoulder-length hair'],
    ['promptJa', ''],
  ])
})

test('旧素材默认定位缺失的日译，保存校验可定位并聚焦隐藏的必填语言', () => {
  const { ref, writes } = setup({ promptZh: '短发', promptEn: 'short hair' })
  expect(field().name).toBe('promptJa')
  expect(field().required).toBe(false)
  act(() => ref.current?.focusField('promptEn'))
  expect(field().name).toBe('promptEn')
  expect(field().required).toBe(true)
  expect(document.activeElement).toBe(field())
  expect(writes).not.toHaveBeenCalled()
})
