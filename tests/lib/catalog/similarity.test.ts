import { expect, test } from 'bun:test'
import { rankSimilarItems } from '@/lib/catalog/similarity'

function candidate(
  id: number,
  tags: string[],
  gender: 'any' | 'male' | 'female' = 'any'
) {
  return { id, tags, gender }
}

test('发长别名合并，排除自身、不兼容性别和只有通用风格相同的素材', () => {
  const ranks = rankSimilarItems('hair', [
    candidate(1, ['锁骨发', '内扣', '披发'], 'female'),
    candidate(2, ['中长发', '内扣'], 'male'),
    candidate(3, ['齐肩', '内扣']),
    candidate(4, ['锁骨发', '披发']),
    candidate(5, ['齐肩', '中长发', '齐肩']),
  ])
  expect(ranks[1]).toEqual([3])
  expect(ranks[3]).toContain(2)
  expect(ranks[5]).toEqual([])
})

test('同等权重时优先少见特征，跨发长降权', () => {
  const ranks = rankSimilarItems('hair', [
    candidate(1, ['短发', '直发', '狼尾', '低层次']),
    candidate(2, ['短发', '直发']),
    candidate(3, ['短发', '狼尾']),
    candidate(4, ['长发', '直发', '低层次']),
    candidate(5, ['直发', '低层次']),
  ])
  expect(ranks[1][0]).toBe(3)
  expect(ranks[1].indexOf(5)).toBeLessThan(ranks[1].indexOf(4))
})

test('姿势至少两个不同标签匹配，最多保留八条，同分按 ID 稳定排序', () => {
  const ranks = rankSimilarItems('pose', [
    ...Array.from({ length: 10 }, (_, i) =>
      candidate(10 - i, ['坐姿', '抬手'])
    ),
    candidate(11, ['坐姿', '坐姿']),
  ])
  expect(ranks[1]).toEqual([2, 3, 4, 5, 6, 7, 8, 9])
  expect(ranks[11]).toEqual([])
})
