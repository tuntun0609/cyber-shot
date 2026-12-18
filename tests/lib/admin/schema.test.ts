import { describe, expect, test } from 'bun:test'
import {
  createItemSchema,
  deleteItemSchema,
  updateItemSchema,
} from '@/lib/admin/schema'

const IMAGE_KEY = 'portraitbase/123e4567-e89b-12d3-a456-426614174000.png'
const SKELETON_KEY = 'portraitbase/123e4567-e89b-12d3-a456-426614174001.webp'

const base = {
  category: 'pose',
  gender: 'any',
  image: { aspectRatio: 0.8, key: IMAGE_KEY },
  name: '站姿',
  promptEn: 'standing',
  promptZh: '站立',
  tags: ['日常'],
}

const ok = (input: unknown) => createItemSchema.safeParse(input).success

test('删除素材必须指定有效类别和正整数 id', () => {
  expect(deleteItemSchema.parse({ category: 'body', id: 1 })).toEqual({
    category: 'body',
    id: 1,
  })
  for (const input of [
    { id: 1 },
    { category: 'other', id: 1 },
    { category: 'pose', id: '1' },
    { category: 'pose', id: 0 },
    { category: 'pose', id: 1.5 },
  ]) {
    expect(deleteItemSchema.safeParse(input).success).toBe(false)
  }
})

describe('createItemSchema', () => {
  test('接受合法输入，并去掉文本首尾空白', () => {
    const result = createItemSchema.parse({ ...base, name: '  站姿  ' })
    expect(result.name).toBe('站姿')
  })

  test('标签去重并保持输入顺序', () => {
    const result = createItemSchema.parse({
      ...base,
      tags: ['b', 'a', 'b', 'a'],
    })
    expect(result.tags).toEqual(['b', 'a'])
  })

  test('标签最多 10 个，每个最长 20 字', () => {
    const eleven = Array.from({ length: 11 }, (_, index) => `t${index}`)
    expect(ok({ ...base, tags: eleven })).toBe(false)
    expect(ok({ ...base, tags: ['x'.repeat(21)] })).toBe(false)
    expect(ok({ ...base, tags: ['x'.repeat(20)] })).toBe(true)
  })

  test('名称 1 到 50 字，纯空白视为空', () => {
    expect(ok({ ...base, name: '   ' })).toBe(false)
    expect(ok({ ...base, name: 'a'.repeat(51) })).toBe(false)
    expect(ok({ ...base, name: 'a'.repeat(50) })).toBe(true)
  })

  test('提示词不超过 1000 字且非空', () => {
    expect(ok({ ...base, promptEn: 'a'.repeat(1001) })).toBe(false)
    expect(ok({ ...base, promptZh: '' })).toBe(false)
    expect(ok({ ...base, promptZh: '字'.repeat(1000) })).toBe(true)
  })

  test('新素材可不填日文，填写时与中英文使用相同的长度限制', () => {
    expect(createItemSchema.parse(base).promptJa).toBeUndefined()
    expect(
      createItemSchema.parse({ ...base, promptJa: ' 立ち姿 ' }).promptJa
    ).toBe('立ち姿')
    expect(ok({ ...base, promptJa: 'あ'.repeat(1001) })).toBe(false)
  })

  test('图片 key 只接受上传接口生成的格式', () => {
    for (const key of [
      '../secret.png',
      'other/123e4567-e89b-12d3-a456-426614174000.png',
      'portraitbase/abc.png',
      'portraitbase/123e4567-e89b-12d3-a456-426614174000.gif',
    ]) {
      expect(ok({ ...base, image: { aspectRatio: 0.8, key } })).toBe(false)
    }
  })

  test('宽高比必须为正数', () => {
    expect(ok({ ...base, image: { aspectRatio: 0, key: IMAGE_KEY } })).toBe(
      false
    )
  })

  test('骨架图只允许动作类别', () => {
    expect(ok({ ...base, skeleton: SKELETON_KEY })).toBe(true)
    expect(ok({ ...base, category: 'hair', skeleton: SKELETON_KEY })).toBe(
      false
    )
    expect(ok({ ...base, category: 'hair' })).toBe(true)
  })

  test('类别和性别只接受枚举值', () => {
    expect(ok({ ...base, category: 'other' })).toBe(false)
    expect(ok({ ...base, gender: 'unknown' })).toBe(false)
  })
})

describe('updateItemSchema', () => {
  const { category: _category, image: _image, ...fields } = base
  const update = { ...fields, id: 1 }
  const okUpdate = (input: unknown) => updateItemSchema.safeParse(input).success

  test('image 和 skeleton 都可以省略，表示保留原值', () => {
    expect(okUpdate(update)).toBe(true)
  })

  test('编辑日文提示词：省略保留原文，空白或显式 null 清除译文', () => {
    expect(updateItemSchema.parse(update).promptJa).toBeUndefined()
    for (const promptJa of ['   ', null]) {
      expect(
        updateItemSchema.parse({ ...update, promptJa }).promptJa
      ).toBeNull()
    }
  })

  test('译名按语言局部更新，区分未提交与显式清空', () => {
    expect(updateItemSchema.parse(update).names).toBeUndefined()
    expect(
      updateItemSchema.parse({ ...update, names: { ja: '  ' } }).names
    ).toEqual({ ja: '' })
    expect(
      updateItemSchema.parse({ ...update, names: { en: ' Bob ' } }).names
    ).toEqual({ en: 'Bob' })
    expect(okUpdate({ ...update, names: { en: 'a'.repeat(161) } })).toBe(false)
  })

  test('skeleton 为 null 表示清除，字符串表示替换', () => {
    expect(okUpdate({ ...update, skeleton: null })).toBe(true)
    expect(okUpdate({ ...update, skeleton: SKELETON_KEY })).toBe(true)
    expect(okUpdate({ ...update, skeleton: '../x.webp' })).toBe(false)
  })

  test('id 必须是正整数', () => {
    expect(okUpdate({ ...update, id: 0 })).toBe(false)
    expect(okUpdate({ ...update, id: 1.5 })).toBe(false)
  })
})

test('发型介绍三语可独立提交，未提交保留，空白清除，过长拒绝', () => {
  const created = createItemSchema.parse({
    ...base,
    category: 'hair',
    descriptionZh: '  柔和的短发。  ',
    descriptionEn: '  Soft short hair.  ',
    descriptionJa: '  ショート。  ',
  })
  expect(created).toMatchObject({
    descriptionZh: '柔和的短发。',
    descriptionEn: 'Soft short hair.',
    descriptionJa: 'ショート。',
  })
  const input = { ...base, id: 1, descriptionZh: ' ', descriptionJa: null }
  const edited = updateItemSchema.parse(input)
  expect(edited.descriptionEn).toBeUndefined()
  expect(edited.descriptionZh).toBeNull()
  expect(edited.descriptionJa).toBeNull()
  expect(
    updateItemSchema.safeParse({ ...input, descriptionEn: 'a'.repeat(1001) })
      .success
  ).toBe(false)
})
