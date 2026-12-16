import type { CatalogRow } from '@/db/schema'
import {
  HAIR_LENGTHS,
  hairFacetTags,
  hairGroupOf,
  primaryHairLength,
} from './browse/hair-facets'
import type { BrowseCategory } from './view'

export type RecommendationCard = Pick<
  CatalogRow,
  'id' | 'name' | 'tags' | 'gender' | 'thumb' | 'thumbAspectRatio'
>

type Candidate = Pick<RecommendationCard, 'id' | 'gender' | 'tags'>

const HAIR_WEIGHTS: Record<string, number> = {
  length: 3,
  bangs: 3,
  curl: 3,
  cut: 3,
  parting: 2,
  style: 1,
  other: 2,
}

function features(item: Candidate, category: BrowseCategory) {
  const hair = category === 'hair'
  const length = hair ? primaryHairLength(item.tags) : undefined
  return {
    id: item.id,
    gender: item.gender,
    length: length ? HAIR_LENGTHS.indexOf(length) : -1,
    tags: new Set(
      (hair ? hairFacetTags(item.tags) : item.tags).filter(Boolean)
    ),
  }
}

type Features = ReturnType<typeof features>

function lengthPenalty(a: number, b: number) {
  return a < 0 || b < 0 ? 0 : 2 * Math.abs(a - b)
}

function compatible(a: Features, b: Features) {
  return (
    a.id !== b.id &&
    (a.gender === 'any' || b.gender === 'any' || a.gender === b.gender)
  )
}

// 只累加共享标签的候选。基础分控制最低相关度，稀有度只影响顺序。
export function rankSimilarItems(category: BrowseCategory, items: Candidate[]) {
  const entries = items.map((item) => features(item, category))
  const index = new Map<string, Features[]>()
  for (const entry of entries) {
    for (const tag of entry.tags) {
      const group = index.get(tag) ?? []
      group.push(entry)
      index.set(tag, group)
    }
  }

  const minimum = category === 'hair' ? 5 : 2
  const related: Record<number, number[]> = {}
  for (const entry of entries) {
    const scores = new Map<
      number,
      { id: number; base: number; score: number }
    >()
    for (const tag of entry.tags) {
      const matches = index.get(tag) ?? []
      const weight = category === 'hair' ? HAIR_WEIGHTS[hairGroupOf(tag)] : 1
      const rarity = 1 + Math.log((1 + items.length) / (1 + matches.length))
      for (const other of matches) {
        if (!compatible(entry, other)) {
          continue
        }
        const rank = scores.get(other.id) ?? {
          id: other.id,
          base: 0,
          score: -lengthPenalty(entry.length, other.length),
        }
        rank.base += weight
        rank.score += weight * rarity
        scores.set(other.id, rank)
      }
    }
    related[entry.id] = Array.from(scores.values())
      .filter(({ base }) => base >= minimum)
      .sort((a, b) => b.score - a.score || a.id - b.id)
      .slice(0, 8)
      .map(({ id }) => id)
  }
  return related
}
