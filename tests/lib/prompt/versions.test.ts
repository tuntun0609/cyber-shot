import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  setSystemTime,
  test,
} from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { PromptConfig, ResolveItem } from '@/lib/prompt/build'
import { createDefaultState, sanitizePromptConfig } from '@/lib/prompt/build'
import {
  deletePromptVersion,
  listPromptVersions,
  PROMPT_DRAFT_KEY,
  savePromptVersion,
} from '@/lib/prompt/versions'

const resolveItem: ResolveItem = (category, id) =>
  category === 'hair' && id === 7
    ? { promptEn: 'Short hair', promptZh: '短发' }
    : undefined

beforeAll(() => GlobalRegistrator.register())
beforeEach(() => localStorage.clear())
afterEach(() => setSystemTime())
afterAll(() => GlobalRegistrator.unregister())

test('archives independent configurations without overwriting the existing draft', () => {
  const config: PromptConfig = {
    format: 'json',
    lang: 'en',
    state: createDefaultState(),
  }
  config.state.hair.itemId = 7
  config.state.subject.choices.age = ['27.5']
  config.state.hair.extra = '耳侧留碎发'
  config.state.accessories.choices.items = ['glasses', 'rings']
  setSystemTime(new Date('2026-11-30T10:00:00Z'))
  const first = savePromptVersion(localStorage, '  窗边  ', config)

  config.format = 'text'
  config.lang = 'zh'
  config.state.subject.choices.age = []
  config.state.hair.extra = '侧光'
  config.state.accessories.choices.items = []
  const draft = JSON.stringify(config)
  localStorage.setItem(PROMPT_DRAFT_KEY, draft)
  setSystemTime(new Date('2026-12-01T10:00:00Z'))
  const second = savePromptVersion(localStorage, '窗边', config)

  const [newer, older] = listPromptVersions(localStorage)
  expect([newer.id, older.id]).toEqual([second.id, first.id])
  expect(older.name).toBe('窗边')
  const restored = sanitizePromptConfig(older.config, resolveItem)
  expect(restored).toMatchObject({
    format: 'json',
    lang: 'en',
    state: {
      accessories: { choices: { items: ['glasses', 'rings'] } },
      hair: { extra: '耳侧留碎发', itemId: 7 },
      subject: { choices: { age: ['27.5'] } },
    },
  })
  expect(sanitizePromptConfig(newer.config, resolveItem)).toEqual(config)

  deletePromptVersion(localStorage, second.id)
  expect(listPromptVersions(localStorage)).toEqual([older])
  expect(localStorage.getItem(PROMPT_DRAFT_KEY)).toBe(draft)
})

test('isolates a corrupt archive and drops retired catalog items only on restore', () => {
  const state = createDefaultState()
  state.hair.itemId = 7
  state.hair.extra = '保留补充'
  savePromptVersion(localStorage, '', { format: 'text', lang: 'zh', state })
  localStorage.setItem(`${PROMPT_DRAFT_KEY}:version:broken`, '{')

  const versions = listPromptVersions(localStorage)
  expect(versions).toHaveLength(1)
  const [version] = versions
  expect(version.name).toBe('未命名版本')
  const restored = sanitizePromptConfig(version.config, () => undefined)
  expect(restored.state.hair.itemId).toBeUndefined()
  expect(restored.state.hair.extra).toBe('保留补充')
  expect(
    sanitizePromptConfig(version.config, resolveItem).state.hair.itemId
  ).toBe(7)
})
