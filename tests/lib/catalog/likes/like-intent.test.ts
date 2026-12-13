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
  expect(sessionStorage.getItem('portraitbase:like-intent')).toContain(latest)
  expect(readLikeIntent(cancelled, item.id)).toBeNull()
  expect(readLikeIntent(latest, item.id + 1)).toBeNull()
  expect(readLikeIntent(latest, item.id)?.previewSearch?.q).toBe('短发')
  clearLikeIntent()
  expect(readLikeIntent(latest, item.id)).toBeNull()
})

test('升级前发起的收藏可以续接一次，清除后不会再次触发', () => {
  const hash = 'like-before-upgrade'
  sessionStorage.setItem(
    'cyber-shot:like-intent',
    JSON.stringify({ hash, id: 7 })
  )
  expect(readLikeIntent(hash, 7)).toEqual({ previewSearch: null })
  expect(sessionStorage.getItem('portraitbase:like-intent')).toContain(hash)
  expect(sessionStorage.getItem('cyber-shot:like-intent')).toBeNull()
  clearLikeIntent()
  expect(readLikeIntent(hash, 7)).toBeNull()
})
