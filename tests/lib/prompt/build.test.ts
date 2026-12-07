import { describe, expect, test } from 'bun:test'
import type { ResolveItem } from '@/lib/prompt/build'
import {
  buildJson,
  buildPrompt,
  buildText,
  createDefaultState,
  createEmptyState,
  sanitizeState,
} from '@/lib/prompt/build'

const resolveItem: ResolveItem = (category, id) =>
  category === 'hair' && id === 7
    ? { promptEn: 'Shoulder-length layered bob.', promptZh: '齐肩层次波波头。' }
    : undefined

describe('createDefaultState', () => {
  test('leaves camera settings and negative terms unselected', () => {
    const state = createDefaultState()
    expect(Object.values(state.camera.choices).flat()).toEqual([])
    expect(state.negative.choices.terms).toEqual([])
  })
})

describe('buildText', () => {
  test('outputs nothing when every section is empty', () => {
    expect(buildText(createEmptyState(), 'zh', resolveItem)).toBe('')
    expect(buildJson(createEmptyState(), 'en', resolveItem)).toBe('')
  })

  test('includes camera settings and negative terms when selected', () => {
    const state = createDefaultState()
    state.camera.choices.focus = ['eye']
    state.negative.choices.terms = ['plastic', 'retouch']
    expect(buildText(state, 'zh', resolveItem)).toBe(
      '技术参数：对焦在最近的眼睛。\n负面词：塑料皮肤、过度美颜。'
    )
  })

  test('joins sections line by line in both languages', () => {
    const state = createEmptyState()
    state.subject.choices.gender = ['female']
    state.subject.choices.age = ['23']
    state.expression.choices.gaze = ['camera']
    state.expression.choices.mouth = ['smile']
    state.reference.choices.image1 = ['identity']
    state.reference.choices.image2 = ['pose']
    state.generation.choices.count = ['4']
    expect(buildText(state, 'zh', resolveItem)).toBe(
      [
        '参考图：图 1 作为身份参考，图 2 作为姿势参考。',
        '主体：女性，23 岁。',
        '表情视线：眼睛看向镜头，嘴角自然上扬、不露齿。',
        '生成张数：一次生成 4 张图片。',
      ].join('\n')
    )
    expect(buildText(state, 'en', resolveItem)).toBe(
      [
        'Reference images: use Image 1 as the identity reference, use Image 2 as the pose reference.',
        'Subject: female, 23 years old.',
        'Expression & gaze: looking into the camera, closed-mouth smile.',
        'Image count: generate 4 images in one batch.',
      ].join('\n')
    )
  })

  test('uses the singular English unit for age one', () => {
    const state = createEmptyState()
    state.subject.choices.age = ['1']
    expect(buildText(state, 'en', resolveItem)).toBe('Subject: 1 year old.')
  })

  test('omits empty, negative or nonfinite ages without losing other subject details', () => {
    const state = createEmptyState()
    state.subject.extra = '戴眼镜'
    for (const age of [[], ['-5'], ['NaN'], ['Infinity']]) {
      state.subject.choices.age = age
      expect(buildText(state, 'zh', resolveItem)).toBe('主体：戴眼镜。')
      expect(JSON.parse(buildJson(state, 'en', resolveItem))).toEqual({
        subject: { notes: '戴眼镜' },
      })
    }
  })

  test('puts the catalog prompt before the free text', () => {
    const state = createEmptyState()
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
    const state = createEmptyState()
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
    const state = createEmptyState()
    state.hair.itemId = 7
    state.hair.extra = 'wispy ends'
    state.accessories.choices.items = ['glasses', 'rings']
    state.aspect.choices.ratio = ['4:5']
    state.generation.choices.count = ['1']
    const json = buildPrompt(state, {
      format: 'json',
      lang: 'en',
      resolveItem,
    })
    expect(JSON.parse(json)).toEqual({
      accessories: { items: ['glasses', 'rings'] },
      aspect_ratio: { ratio: '4:5' },
      generation: { count: '1 image' },
      hair: { description: 'Shoulder-length layered bob', notes: 'wispy ends' },
    })
  })

  test('places reference options under their target field keys', () => {
    const state = createEmptyState()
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
  test('drops retired selections from a saved draft without losing current fields or notes', () => {
    const state = sanitizeState(
      {
        expression: { choices: { gaze: ['down'], mood: ['relaxed'] } },
        reference: { choices: { image3: ['style'], preserve: ['features'] } },
        subject: {
          choices: {
            age: ['30s'],
            ethnicity: ['east-asian'],
            gender: ['male'],
          },
          extra: '身高约 170 cm',
          itemId: 42,
        },
      },
      () => ({ promptEn: 'Body reference', promptZh: '身材参考' })
    )
    expect(state.reference.choices).toEqual({
      image1: [],
      image2: [],
      image3: ['style'],
    })
    expect(state.subject.choices).toEqual({ age: [], gender: ['male'] })
    expect(state.subject.extra).toBe('身高约 170 cm')
    expect(state.subject.itemId).toBeUndefined()
    expect(state.expression.choices).toEqual({ gaze: ['down'], mouth: [] })
  })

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
    expect(state.negative.choices.terms).toEqual([])
  })

  test('falls back to defaults for invalid input', () => {
    expect(sanitizeState(null, resolveItem)).toEqual(createDefaultState())
  })
})
