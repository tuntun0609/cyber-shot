import { expect, mock, test } from 'bun:test'
import { generateItemName } from '@/lib/admin/item-names.server'
import { nameSuggestionSchema } from '@/lib/admin/schema'

test('仅接受非空中文原名和英日目标，限制发送给 AI 的文本长度', () => {
  expect(
    nameSuggestionSchema.parse({ source: '  波波头  ', target: 'ja' }).source
  ).toBe('波波头')
  for (const data of [
    { source: ' ', target: 'en' },
    { source: '长'.repeat(51), target: 'ja' },
    { source: '站姿', target: 'zh' },
  ]) {
    expect(nameSuggestionSchema.safeParse(data).success).toBe(false)
  }
})

const input = { source: '波波头', target: 'ja' } as const

test('向模型发送中文和选定的目标语言并返回候选译名', async () => {
  const run = mock().mockResolvedValue({ translated_text: ' ボブ ' })
  expect(await generateItemName({ run }, input)).toBe('ボブ')
  expect(run.mock.calls).toEqual([
    [
      '@cf/meta/m2m100-1.2b',
      { text: '波波头', source_lang: 'zh', target_lang: 'ja' },
    ],
  ])
})

test.each([
  { request_id: 'queued' },
  { translated_text: ' ' },
  { translated_text: 'a'.repeat(161) },
])('未完成、空白或超长的结果不能作为候选译名', async (output) => {
  const run = mock().mockResolvedValue(output)
  await expect(generateItemName({ run }, input)).rejects.toThrow(
    '未获得可用的候选译名'
  )
})
