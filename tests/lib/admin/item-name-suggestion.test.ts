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
    { source: '站姿', target: 'ja', category: 'other' },
  ]) {
    expect(nameSuggestionSchema.safeParse(data).success).toBe(false)
  }
})

const input = {
  category: 'hair',
  source: '齐下巴波波头',
  target: 'ja',
} as const

function completion(content: string | null, finishReason = 'stop') {
  return { choices: [{ finish_reason: finishReason, message: { content } }] }
}

test.each([
  { data: input, label: ' あごラインボブ ', domain: '发型', language: '日文' },
  {
    data: { category: 'pose', source: '侧身回眸', target: 'en' } as const,
    label: 'Side pose looking back',
    domain: '摄影姿势',
    language: '英文',
  },
])(
  '依据类别和目标语言翻译，只把候选名称交给编辑器',
  async ({ data, label, domain, language }) => {
    const run = mock().mockResolvedValue(
      completion(JSON.stringify({ name: label }))
    )
    expect(await generateItemName({ run }, data)).toBe(label.trim())
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledWith(
      '@cf/google/gemma-4-26b-a4b-it',
      expect.objectContaining({
        messages: [
          { role: 'system', content: expect.stringContaining(language) },
          { role: 'user', content: data.source },
        ],
      })
    )
    expect(run.mock.calls[0][1].messages[0].content).toContain(domain)
  }
)

test.each([
  { choices: [] },
  completion('{"name":"Bob"}', 'length'),
  completion(null),
  completion('这里是你的翻译：Bob'),
  completion('{"name":" "}'),
  completion(JSON.stringify({ name: 'a'.repeat(161) })),
  completion(JSON.stringify({ name: 'Bob\nAnother option' })),
])('残缺回复、说明文字和不合法的名称不能作为候选译名', async (output) => {
  const run = mock().mockResolvedValue(output)
  await expect(generateItemName({ run }, input)).rejects.toThrow()
})
