import { expect, test } from 'bun:test'
import type { ResolveItem } from '@/lib/prompt/build'
import { buildJson, buildText, createEmptyState } from '@/lib/prompt/build'
import { parsePromptJson } from '@/lib/prompt/import'

const hair = {
  category: 'hair',
  deprecated: false,
  id: 7,
  promptEn: 'Layered bob.',
  promptZh: '层次波波头。',
} as const
const pose = {
  category: 'pose',
  deprecated: false,
  id: 12,
  promptEn: 'Resting chin on hand.',
  promptZh: '单手托腮。',
} as const
const catalog = [hair, pose, { ...hair, deprecated: true, id: 8 }]
const resolveItem: ResolveItem = (category, id) =>
  catalog.find((item) => item.category === category && item.id === id)

test.each(['en', 'zh'] as const)(
  'round-trips a generated %s prompt into editable selections',
  (lang) => {
    const state = createEmptyState()
    state.reference.choices.image1 = ['identity']
    state.subject.choices.age = ['23.5']
    state.subject.extra = '气质清甜亲切。'
    state.hair.itemId = hair.id
    state.hair.choices.color = ['dark-brown']
    state.pose.itemId = pose.id
    state.pose.extra = '自由备注 / free text'
    state.accessories.choices.items = ['glasses', 'rings']
    state.aspect.choices.ratio = ['4:5']
    state.negative.choices.terms = ['watermark']
    const source = buildJson(state, lang, resolveItem)
    expect(JSON.parse(source).subject.age).toBe(23.5)
    const { config, warnings } = parsePromptJson(
      source,
      catalog,
      lang === 'en' ? 'zh' : 'en'
    )
    expect(config).toEqual({ format: 'json', lang, state })
    expect(buildJson(config.state, config.lang, resolveItem)).toBe(source)
    expect(warnings).toEqual([])
  }
)

test('round-trips composition independently of framing and composition references', () => {
  const input = {
    composition: {
      negative_space: 'negative space on the right',
      notes: '右上角留给标题',
      position: 'subject on the left of the frame',
      technique: 'rule of thirds',
    },
    framing: { shot: 'waist-up shot' },
    reference: { image1: 'composition reference' },
  }
  const { config, warnings } = parsePromptJson(JSON.stringify(input), [], 'zh')
  expect(warnings).toEqual([])
  expect(JSON.parse(buildJson(config.state, config.lang, resolveItem))).toEqual(
    input
  )
  expect(buildText(config.state, 'zh', resolveItem)).toBe(
    [
      '参考图：图 1 作为构图参考。',
      '取景：腰部以上半身。',
      '构图：人物位于画面左侧，三分法构图，画面右侧留白，右上角留给标题。',
    ].join('\n')
  )
})

test('preserves unknown text alongside notes and does not reintroduce omitted defaults', () => {
  const { config, sections, warnings } = parsePromptJson(
    JSON.stringify({
      hair: { notes: '发尾内扣。', color: '雾蓝' },
      lighting: {
        details: ['soft window light', 'soft window light', 'edge glow'],
        placement: 'overhead',
      },
    }),
    [],
    'zh'
  )
  expect(sections).toEqual(['发型', '光线'])
  expect(config.lang).toBe('en')
  expect(config.state.hair).toEqual({
    choices: { color: [] },
    extra: '雾蓝\n发尾内扣。',
  })
  expect(config.state.lighting.choices.details).toEqual(['soft-window-light'])
  expect(config.state.lighting.extra).toBe('edge glow\nplacement: overhead')
  expect(config.state.negative.choices.terms).toEqual([])
  expect(config.state.camera.choices.focus).toEqual([])
  expect(warnings.join('\n')).toContain('hair.color')
  expect(warnings.join('\n')).toContain('lighting.placement')
})

test('uses only unique active descriptions in the correct catalog; a match alone can identify the language', () => {
  const source = '{"hair":{"description":"Layered bob","notes":"wispy ends"}}'
  const wrongCategory = { ...hair, category: 'pose', id: 13 } as const
  const { config } = parsePromptJson(source, [...catalog, wrongCategory], 'zh')
  expect(config.lang).toBe('en')
  expect(config.state.hair.itemId).toBe(hair.id)
  for (const items of [
    [wrongCategory, { ...hair, deprecated: true }],
    [hair, { ...hair, id: 9 }],
  ]) {
    const preview = parsePromptJson(source, items, 'zh')
    expect(preview.config.lang).toBe('zh')
    expect(preview.config.state.hair.itemId).toBeUndefined()
    expect(preview.config.state.hair.extra).toBe('Layered bob\nwispy ends')
    expect(preview.warnings.join('\n')).toContain('hair.description')
  }
})

test.each([
  { subject: { age: 0 } },
  { aspect_ratio: { ratio: '4:5' }, camera: { aperture: 'f/2' } },
  { hair: { notes: 'English free text does not imply an output language' } },
  { hair: { color: '深棕' }, subject: { gender: 'female' } },
])(
  'keeps the current language when the evidence is neutral or mixed',
  (input) => {
    for (const lang of ['zh', 'en'] as const) {
      expect(parsePromptJson(JSON.stringify(input), [], lang).config.lang).toBe(
        lang
      )
    }
  }
)

test.each([
  ['{', 'JSON 语法'],
  ['[]', 'JSON 对象'],
  ['null', 'JSON 对象'],
  ['{}', '没有可导入'],
  ['{"makeup":{"skin":[]},"hair":{"notes":"  "}}', '没有可导入'],
  ['{"hair":{"color":"深棕"},"other":{}}', 'other'],
  ['{"hair":[]}', 'hair'],
  ['{"hair":{"color":["深棕"]}}', 'hair.color'],
  ['{"hair":{"description":false}}', 'hair.description'],
  ['{"pose":{"notes":null}}', 'pose.notes'],
  ['{"makeup":{"skin":"保留毛孔"}}', 'makeup.skin'],
  ['{"makeup":{"skin":["保留毛孔",123]}}', 'makeup.skin[1]'],
  ['{"subject":{"age":-1}}', 'subject.age'],
  ['{"subject":{"height":{"cm":175}}}', 'subject.height'],
])('rejects invalid or empty input %s', (source, reason) => {
  expect(() => parsePromptJson(source, [], 'zh')).toThrow(reason)
})
