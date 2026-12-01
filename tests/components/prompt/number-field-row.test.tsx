import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act, useState } from 'react'
import { NumberFieldRow } from '@/components/prompt/number-field-row'
import type { PromptSection } from '@/lib/prompt/fields'
import { SECTIONS } from '@/lib/prompt/fields'

beforeAll(() => {
  GlobalRegistrator.register()
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
})
afterAll(async () => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
  await GlobalRegistrator.unregister()
})

function AgeEditor() {
  const [values, setValues] = useState<string[]>([])
  const subject: PromptSection | undefined = SECTIONS.find(
    (s) => s.key === 'subject'
  )
  const age = subject?.fields.find((field) => field.key === 'age')
  if (age?.type !== 'number') {
    throw new Error('Missing age field')
  }
  return (
    <NumberFieldRow field={age} onChange={setValues} value={values[0] ?? ''} />
  )
}

test('age buttons offset the typed value without snapping it to a multiple of five', async () => {
  const { createRoot } = await import('react-dom/client')
  const host = document.createElement('div')
  const root = createRoot(host)
  try {
    act(() => root.render(<AgeEditor />))
    const input = host.querySelector('input')
    const [minus, plus] = host.querySelectorAll('button')
    if (!input) {
      throw new Error('Missing age input')
    }
    const type = (text: string) =>
      act(() => {
        Reflect.set(HTMLInputElement.prototype, 'value', text, input)
        input.dispatchEvent(new InputEvent('input', { bubbles: true }))
      })

    type('23')
    expect(input.validity.valid).toBe(true)
    expect(input.getAttribute('aria-invalid')).toBe('false')
    act(() => plus.click())
    expect(input.value).toBe('28')
    type('23')
    act(() => minus.click())
    expect(input.value).toBe('18')

    type('5.1')
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' })
      )
    })
    expect(input.value).toBe('0.1')
    act(() => minus.click())
    expect(input.value).toBe('0')
    expect(minus.disabled).toBe(true)
    type('')
    expect(input.value).toBe('')
    act(() => plus.click())
    expect(input.value).toBe('5')
  } finally {
    act(() => root.unmount())
  }
})
