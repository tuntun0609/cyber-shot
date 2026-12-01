import { describe, expect, test } from 'bun:test'
import type { ResolveItem } from '@/lib/prompt/build'
import {
  buildJson,
  buildPrompt,
  buildText,
  createDefaultState,
  sanitizeState,
} from '@/lib/prompt/build'

const resolveItem: ResolveItem = (category, id) =>
  category === 'hair' && id === 7
    ? { promptEn: 'Shoulder-length layered bob.', promptZh: '齐肩层次波波头。' }
    : undefined

function emptyState() {
  const state = createDefaultState()
  state.negative.choices.terms = []
  state.camera.choices.focus = []
  return state
}

describe('createDefaultState', () => {
  test('presets the negative terms and focus point only', () => {
    const text = buildText(createDefaultState(), 'zh', resolveItem)
    expect(text).toBe(
      '技术参数：对焦在最近的眼睛。\n负面词：塑料皮肤、过度美颜、五官变形、多余手指。'
    )
  })
})

describe('buildText', () => {
  test('outputs nothing when every section is empty', () => {
    expect(buildText(emptyState(), 'zh', resolveItem)).toBe('')
    expect(buildJson(emptyState(), 'en', resolveItem)).toBe('')
  })

  test('joins sections line by line in both languages', () => {
    const state = emptyState()
    state.subject.choices.gender = ['female']
    state.subject.choices.age = ['30s']
    state.expression.choices.mood = ['relaxed', 'confident']
    state.reference.choices.image1 = ['identity']
    state.reference.choices.preserve = ['features', 'skin']
    expect(buildText(state, 'zh', resolveItem)).toBe(
      [
        '参考图：图 1 作为身份参考，保持参考图中人物的五官、肤色不变。',
        '主体：女性，30 多岁。',
        '表情视线：放松、自信的神情。',
      ].join('\n')
    )
    expect(buildText(state, 'en', resolveItem)).toBe(
      [
        'Reference images: use Image 1 as the identity reference, keep the facial features, skin tone from the reference unchanged.',
        'Subject: female, in their 30s.',
        'Expression & gaze: relaxed, confident expression.',
      ].join('\n')
    )
  })

  test('puts the catalog prompt before the free text', () => {
    const state = emptyState()
    state.hair.itemId = 7
    state.hair.choices.color = ['dark-brown']
    state.hair.extra = '  耳侧留碎发。 '
    expect(buildText(state, 'zh', resolveItem)).toBe(
      '发型：齐肩层次波波头，深棕发色，耳侧留碎发。'
    )
    expect(buildText(state, 'en', resolveItem)).toBe(
      'Hair: Shoulder-length layered bob, dark brown hair, 耳侧留碎发.'
    )
  })

  test('outputs the reference skin, light and background options in both languages', () => {
    const state = emptyState()
    state.makeup.choices.skin = [
      'fine-pores-cheeks',
      'jaw-peach-fuzz',
      'nose-subtle-shine',
    ]
    state.lighting.choices.details = ['soft-window-light']
    state.background.choices.details = ['deep-green-tree-shadows']
    expect(buildText(state, 'zh', resolveItem)).toBe(
      [
        '妆容皮肤：两颊可见细小毛孔、下颌带淡淡绒毛、鼻尖微亮。',
        '光线：柔和窗光。',
        '背景：树影深绿。',
      ].join('\n')
    )
    expect(buildText(state, 'en', resolveItem)).toBe(
      [
        'Makeup & skin: fine pores visible on the cheeks, a faint layer of peach fuzz along the jawline, a subtle shine on the tip of the nose.',
        'Lighting: soft window light.',
        'Background: deep green tree shadows.',
      ].join('\n')
    )
  })
})

describe('buildJson', () => {
  test('produces valid JSON with English keys', () => {
    const state = emptyState()
    state.hair.itemId = 7
    state.hair.extra = 'wispy ends'
    state.accessories.choices.items = ['glasses', 'rings']
    state.aspect.choices.ratio = ['4:5']
    const json = buildPrompt(state, {
      format: 'json',
      lang: 'en',
      resolveItem,
    })
    expect(JSON.parse(json)).toEqual({
      accessories: { items: ['glasses', 'rings'] },
      aspect_ratio: { ratio: '4:5' },
      hair: { description: 'Shoulder-length layered bob', notes: 'wispy ends' },
    })
  })

  test('places reference options under their target field keys', () => {
    const state = emptyState()
    state.makeup.choices.skin = ['pink-complexion']
    state.lighting.choices.details = ['bright-window-light']
    state.background.choices.details = ['deep-green-tree-shadows']
    const json = buildPrompt(state, {
      format: 'json',
      lang: 'en',
      resolveItem,
    })
    expect(JSON.parse(json)).toEqual({
      background: { details: ['deep green tree shadows'] },
      lighting: { details: ['bright window light'] },
      makeup: { skin: ['a subtle pink translucency in the complexion'] },
    })
  })
})

describe('sanitizeState', () => {
  test('drops unknown options, extra single choices and stale items', () => {
    const state = sanitizeState(
      {
        hair: { choices: { color: ['black', 'grey'] }, extra: 'x', itemId: 7 },
        pose: { choices: { orientation: ['nope'] }, itemId: 3 },
        subject: { choices: 'broken', extra: 1 },
      },
      resolveItem
    )
    expect(state.hair).toEqual({
      choices: { color: ['black'] },
      extra: 'x',
      itemId: 7,
    })
    expect(state.pose).toEqual({
      choices: { orientation: [] },
      extra: '',
      itemId: undefined,
    })
    expect(state.subject.extra).toBe('')
    expect(state.negative.choices.terms).toHaveLength(4)
  })

  test('falls back to defaults for invalid input', () => {
    expect(sanitizeState(null, resolveItem)).toEqual(createDefaultState())
  })
})
