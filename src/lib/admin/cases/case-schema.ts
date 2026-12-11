import { z } from 'zod'
import { uploadKeySchema } from '@/lib/admin/schema'

const id = z.number().int().positive()
export const CASE_PROMPT_LIMIT = 16_000
export const casePrioritySchema = z.number().int().nonnegative()
const fields = {
  featuredPriority: casePrioritySchema.optional(),
  itemId: id,
  prompt: z
    .string()
    .trim()
    .max(CASE_PROMPT_LIMIT)
    .transform((text) => text || null),
}

export const saveCaseSchema = z.discriminatedUnion('mode', [
  z.object({
    ...fields,
    image: z.string().trim().min(1).max(2048),
    mode: z.literal('add'),
  }),
  z.object({ ...fields, id, mode: z.literal('edit') }),
])
export const deleteCaseSchema = z.object({ id, itemId: id })

const TRAILING_SLASH = /\/$/u
const ENCODED_SLASH = /%2f/iu
const IMAGE_KEY = /^(?:[^/\\?#%]+\/)*[^/\\?#%]+\.(?:png|jpe?g|webp)$/iu

export function parseCaseImageUrl(input: string, baseUrl?: string) {
  const base = baseUrl && URL.canParse(baseUrl) ? new URL(baseUrl) : null
  const url = URL.canParse(input) ? new URL(input) : null
  if (
    !(base && url) ||
    url.protocol !== 'https:' ||
    url.origin !== base.origin ||
    url.username ||
    url.password
  ) {
    throw new Error('请粘贴本站图床的原图地址，或上传本地图片')
  }
  const prefix = `${base.pathname.replace(TRAILING_SLASH, '')}/`
  if (!url.pathname.startsWith(prefix) || ENCODED_SLASH.test(url.pathname)) {
    throw new Error('图片不在本站图床目录中')
  }
  const key = decodeURIComponent(url.pathname.slice(prefix.length))
  if (key.startsWith('cdn-cgi/') || !IMAGE_KEY.test(key)) {
    throw new Error(
      '请使用 PNG、JPG 或 WebP 的原图地址，不要使用缩略图变换地址'
    )
  }
  // 预览与发布使用同一张原图，不保留查询串中的图片处理参数。
  url.search = ''
  url.hash = ''
  return { key, src: url.href }
}

export function resolveCaseImage(input: string, baseUrl?: string): string {
  return uploadKeySchema.safeParse(input).success
    ? input
    : parseCaseImageUrl(input, baseUrl).key
}
