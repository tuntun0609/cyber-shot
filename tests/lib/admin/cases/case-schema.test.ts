import { describe, expect, test } from 'bun:test'
import {
  parseCaseImageUrl,
  resolveCaseImage,
  saveCaseSchema,
} from '@/lib/admin/cases/case-schema'

const host = 'https://img.portraitbase.cc'

describe('案例图片来源', () => {
  test('预览使用配置的图床目录和发布用的原图，不带变换参数', () => {
    const base = `${host}/originals/`
    const src = `${base}photos/${encodeURIComponent('写真 1')}.jpg`
    const preview = parseCaseImageUrl(`${src}?width=48#thumb`, base)
    expect(preview).toEqual({ key: 'photos/写真 1.jpg', src })
    expect(resolveCaseImage(preview.src, base)).toBe(preview.key)
    expect(() => parseCaseImageUrl(src)).toThrow()
    expect(() =>
      parseCaseImageUrl(
        'portraitbase/123e4567-e89b-12d3-a456-426614174000.webp',
        base
      )
    ).toThrow()
  })

  test('使用原始对象 key 去重，支持中文、空格和链接中的查询串', () => {
    expect(
      resolveCaseImage(`${host}/photos/%E5%86%99%E7%9C%9F%201.jpg?v=1`, host)
    ).toBe('photos/写真 1.jpg')
    const key = 'portraitbase/123e4567-e89b-12d3-a456-426614174000.webp'
    expect(resolveCaseImage(key)).toBe(key)
  })

  test('不接受外站、非原图、其他目录和伪装成上传结果的字符串', () => {
    for (const input of [
      'https://img.portraitbase.cc.example.org/photo.jpg',
      'https://img.portraitbase.cc@other.example/photo.jpg',
      'http://img.portraitbase.cc/photo.jpg',
      `${host}/cdn-cgi/image/width=50/photo.jpg`,
      `${host}/photo.svg`,
      `${host}/photos%2fother.jpg`,
      'photos/unregistered.jpg',
    ]) {
      expect(() => resolveCaseImage(input, host)).toThrow()
    }
    expect(() =>
      resolveCaseImage(`${host}/private/photo.jpg`, `${host}/public`)
    ).toThrow()
  })

  test('案例只接收一个素材编号，作者和审核信息不能由客户端指定', () => {
    const input = {
      image: `${host}/demo.png`,
      mode: 'add',
      prompt: '  ',
    }
    const parsed = saveCaseSchema.parse({
      ...input,
      itemId: 66,
      authorId: 'user_other',
      reviewedBy: 'user_other',
      reviewedAt: 1,
      status: 'rejected',
    })
    expect(parsed).toEqual({
      ...input,
      itemId: 66,
      prompt: null,
    })
    expect(
      saveCaseSchema.safeParse({ ...input, itemIds: [66, 74] }).success
    ).toBe(false)
  })
})

describe('案例精选优先级', () => {
  test.each(['add', 'edit'] as const)('%s 只接受非负安全整数', (mode) => {
    const input = { id: 12, image: 'case.jpg', itemId: 66, mode, prompt: '' }
    for (const featuredPriority of [0, 20]) {
      expect(
        saveCaseSchema.parse({ ...input, featuredPriority }).featuredPriority
      ).toBe(featuredPriority)
    }
    for (const featuredPriority of [
      -1,
      1.5,
      Number.MAX_SAFE_INTEGER + 1,
      '10',
      null,
    ]) {
      expect(
        saveCaseSchema.safeParse({ ...input, featuredPriority }).success
      ).toBe(false)
    }
  })
})
