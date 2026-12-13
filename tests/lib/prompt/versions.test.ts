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
  readPromptDraft,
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

test('迁移旧草稿和多个存档，优先保留新值，删除后不再出现', () => {
  const oldKey = 'cyber-shot:prompt-builder'
  const draft = JSON.stringify({ state: createDefaultState() })
  const archive = (name: string) =>
    JSON.stringify({
      config: JSON.parse(draft),
      createdAt: '2026-12-01T10:00:00Z',
      name,
    })
  localStorage.setItem(oldKey, draft)
  for (const id of ['a', 'b', 'c']) {
    localStorage.setItem(`${oldKey}:version:${id}`, archive(id))
  }
  localStorage.setItem('portraitbase:prompt-builder:version:b', archive('新版'))
  expect(readPromptDraft(localStorage)).toBe(draft)
  expect(localStorage.getItem('portraitbase:prompt-builder')).toBe(draft)
  expect(localStorage.getItem(oldKey)).toBeNull()
  localStorage.setItem(oldKey, '已过期的草稿')
  expect(readPromptDraft(localStorage)).toBe(draft)
  const versions = listPromptVersions(localStorage)
  expect(versions.map(({ name }) => name).sort()).toEqual(['a', 'c', '新版'])
  expect(localStorage.getItem(`${oldKey}:version:a`)).toBeNull()
  expect(localStorage.getItem(`${PROMPT_DRAFT_KEY}:version:c`)).toBe(
    archive('c')
  )
  deletePromptVersion(localStorage, 'b')
  expect(
    listPromptVersions(localStorage)
      .map(({ id }) => id)
      .sort()
  ).toEqual(['a', 'c'])
})

test('写入失败时旧草稿仍可读取，之后可以重试迁移', () => {
  const oldKey = 'cyber-shot:prompt-builder'
  localStorage.setItem(oldKey, 'draft')
  const fullStorage: Storage = {
    clear: () => localStorage.clear(),
    getItem: (key) => localStorage.getItem(key),
    key: (index) => localStorage.key(index),
    length: localStorage.length,
    removeItem: (key) => localStorage.removeItem(key),
    setItem() {
      throw new Error('Quota exceeded')
    },
  }
  expect(readPromptDraft(fullStorage)).toBe('draft')
  expect(localStorage.getItem(oldKey)).toBe('draft')
  expect(localStorage.getItem(PROMPT_DRAFT_KEY)).toBeNull()
  expect(readPromptDraft(localStorage)).toBe('draft')
  expect(localStorage.getItem(oldKey)).toBeNull()
})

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
