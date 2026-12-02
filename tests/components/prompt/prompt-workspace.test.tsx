import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  spyOn,
  test,
} from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { PromptWorkspace } from '@/components/prompt/prompt-workspace'
import { SECTIONS } from '@/lib/prompt/fields'

let client: typeof import('react-dom/client')
let host: HTMLDivElement
let root: Root

beforeAll(async () => {
  GlobalRegistrator.register({ url: 'http://localhost/tools/prompt' })
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  client = await import('react-dom/client')
})
beforeEach(() => {
  window.history.replaceState(null, '', '/tools/prompt')
  host = document.createElement('div')
  document.body.append(host)
  root = client.createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  window.scrollTo(0, 0)
  Reflect.deleteProperty(document.documentElement, 'scrollHeight')
})
afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

function get<T extends HTMLElement>(selector: string) {
  const element = host.querySelector<T>(selector)
  if (!element) {
    throw new Error(`Missing ${selector}`)
  }
  return element
}

function render(text = '窗光') {
  act(() =>
    root.render(
      <PromptWorkspace
        form={SECTIONS.map(({ key, label }) => (
          <details key={key} open={key !== 'reference'}>
            <summary id={`module-${key}`}>{label.zh}</summary>
            <textarea aria-label={`${label.zh}补充`} />
          </details>
        ))}
        output={text}
      >
        <pre>{text}</pre>
      </PromptWorkspace>
    )
  )
}

test('jump opens the original section without resetting the form or the TOC disclosure', () => {
  render()
  const toc = get<HTMLDetailsElement>('nav details')
  const subject = get('summary#module-subject')
  const note = get<HTMLTextAreaElement>('textarea[aria-label="主体补充"]')
  note.value = '保留的草稿'
  act(() => subject.click())
  expect(toc.open).toBe(true)
  expect(host.querySelectorAll('nav ol a')).toHaveLength(SECTIONS.length)

  const reference = get('summary#module-reference')
  expect(reference.closest('details')?.open).toBe(false)
  act(() => get('nav a[href="#module-reference"]').click())
  expect(reference.closest('details')?.open).toBe(true)
  expect(document.activeElement).toBe(reference)

  act(() => get('nav summary').click())
  render('已更新的提示词')
  expect(toc.open).toBe(false)
  expect(get('section pre').textContent).toBe('已更新的提示词')
  expect(subject.closest('details')?.open).toBe(false)
  expect(note.value).toBe('保留的草稿')
})

test('a direct fragment opens the initially folded reference section', () => {
  window.history.replaceState(null, '', '#module-reference')
  render()
  expect(get('#module-reference').closest('details')?.open).toBe(true)
})

const sectionHeight = 200
const anchorTop = 80

// happy-dom 不计算布局，模拟各标题的位置及包含页脚的实际滚动范围。
function mockScrollRange(afterForm: number) {
  const pageHeight = SECTIONS.length * sectionHeight + afterForm
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    value: pageHeight,
  })
  const boundsAt = (index: number) => () =>
    new DOMRect(0, index * sectionHeight - window.scrollY, 300, 40)
  for (const [index, section] of SECTIONS.entries()) {
    const heading = get(`#module-${section.key}`)
    heading.style.scrollMarginTop = `${anchorTop}px`
    spyOn(heading, 'getBoundingClientRect').mockImplementation(boundsAt(index))
  }
  spyOn(get('#prompt-result'), 'getBoundingClientRect').mockImplementation(
    boundsAt(SECTIONS.length)
  )
  window.dispatchEvent(new Event('resize'))
  return pageHeight - window.innerHeight
}

async function notifyNavigation(type: 'scroll' | 'hashchange') {
  await act(async () => {
    window.dispatchEvent(new Event(type))
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => resolve())
    )
  })
}

test('the desktop TOC tracks the last section and fragment changes at the same scroll limit', async () => {
  render()
  window.scrollTo(0, mockScrollRange(120))
  await notifyNavigation('scroll')
  expect(get('nav [aria-current="location"]').textContent).toBe('生成张数')

  window.history.replaceState(null, '', '#module-negative')
  await notifyNavigation('hashchange')
  expect(get('nav [aria-current="location"]').textContent).toBe('负面词')
})

test('a collapsed mobile TOC tracks scrolling and remembers where to return from a short result', async () => {
  render()
  get('nav').style.position = 'sticky'
  act(() => get('nav summary').click())
  const maxScroll = mockScrollRange(300)
  const lighting = SECTIONS.findIndex(({ key }) => key === 'lighting')
  window.scrollTo(0, lighting * sectionHeight - anchorTop)
  await notifyNavigation('scroll')
  expect(get('nav [aria-current="location"]').textContent).toBe('光线')
  expect(get<HTMLDetailsElement>('nav details').open).toBe(false)
  window.scrollTo(0, maxScroll)
  await notifyNavigation('scroll')
  expect(host.querySelector('nav [aria-current]')).toBeNull()
  const back = Array.from(host.querySelectorAll('a')).find(
    (link) => link.textContent === '返回光线'
  )
  expect(back?.getAttribute('href')).toBe('#module-lighting')
})
