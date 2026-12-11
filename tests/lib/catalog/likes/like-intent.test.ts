import { afterAll, beforeAll, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  beginLikeIntent,
  clearLikeIntent,
  readLikeIntent,
} from '@/lib/catalog/likes/like-intent'

beforeAll(() => GlobalRegistrator.register({ url: 'https://example.test/' }))
afterAll(() => GlobalRegistrator.unregister())

test('只续接当前标签页、当前素材最新一次登录点击，保留快速预览的筛选条件', () => {
  const item = { category: 'hair', id: 7 } as const
  const start = () => beginLikeIntent(item, { q: '短发' }).split('#')[1]
  const cancelled = start()
  expect(readLikeIntent('', item.id)).toBeNull()
  const latest = start()
  expect(readLikeIntent(cancelled, item.id)).toBeNull()
  expect(readLikeIntent(latest, item.id + 1)).toBeNull()
  expect(readLikeIntent(latest, item.id)?.previewSearch?.q).toBe('短发')
  clearLikeIntent()
  expect(readLikeIntent(latest, item.id)).toBeNull()
})
