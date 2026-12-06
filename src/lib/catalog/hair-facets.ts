import * as m from '@/paraglide/messages'

export const HAIR_LENGTHS = [
  {
    tag: '短发',
    label: m.facet_short,
    aliases: ['超短发', '齐耳', '下巴', '齐颈'],
  },
  { tag: '中长发', label: m.facet_medium, aliases: ['锁骨发', '齐肩'] },
  { tag: '长发', label: m.facet_long, aliases: [] },
] as const

export type HairLength = (typeof HAIR_LENGTHS)[number]

const lengthByTag = new Map<string, HairLength>(
  HAIR_LENGTHS.flatMap((length) =>
    [length.tag, ...length.aliases].map((tag) => [tag, length] as const)
  )
)

export function hairLengthOf(tag: string) {
  return lengthByTag.get(tag)
}

export function primaryHairLength(tags: readonly string[]) {
  // 素材同时标注多个长度时，沿用原分组规则，取较长的一档。
  return HAIR_LENGTHS.findLast((length) =>
    tags.some((tag) => hairLengthOf(tag) === length)
  )
}

export function hairFacetTags(tags: readonly string[]): string[] {
  const length = primaryHairLength(tags)
  const others = tags.filter((tag) => !hairLengthOf(tag))
  return length ? [length.tag, ...others] : others
}

export function normalizeHairFilterTags(tags: readonly string[]): string[] {
  return [...new Set(tags.map((tag) => hairLengthOf(tag)?.tag ?? tag))]
}

export interface HairTagGroup {
  key: string
  label: string
  tags: readonly string[]
}

export const HAIR_TAG_GROUPS: readonly HairTagGroup[] = [
  {
    key: 'length',
    get label() {
      return m.catalog_browser_length()
    },
    tags: HAIR_LENGTHS.map(({ tag }) => tag),
  },
  {
    key: 'bangs',
    get label() {
      return m.facet_bangs()
    },
    tags: [
      '齐刘海',
      '八字刘海',
      '空气刘海',
      '法式刘海',
      '碎刘海',
      '卷刘海',
      '短刘海',
      '微厚刘海',
      '无刘海',
      '露额',
    ],
  },
  {
    key: 'parting',
    get label() {
      return m.facet_parting()
    },
    tags: ['中分', '侧分', '微分', '无明显分缝'],
  },
  {
    key: 'curl',
    get label() {
      return m.facet_curl()
    },
    tags: [
      '直发',
      '内扣',
      '外翘',
      '微卷',
      '大波浪',
      '水波纹',
      '连续波纹',
      '法式卷',
      '慵懒卷',
      '木马卷',
      '羊毛卷',
      '芭比卷',
      '螺旋卷',
      '密集小卷',
      '蓬松',
    ],
  },
  {
    key: 'cut',
    get label() {
      return m.facet_cut()
    },
    tags: [
      '低层次',
      '层次',
      '高层次',
      '碎剪',
      '齐切',
      '渐变',
      '波波头',
      '狼尾',
      '碎盖',
      '微分碎盖',
      '短碎发',
      '栗子头',
      '圆寸',
      '板寸',
      '平顶',
      '精灵短发',
    ],
  },
  {
    key: 'style',
    get label() {
      return m.facet_style()
    },
    tags: ['日系', '中性', '男孩风', '黑发', '披发', '露耳'],
  },
]

export function hairGroupOf(tag: string): string {
  for (const group of HAIR_TAG_GROUPS) {
    if (group.tags.includes(tag)) {
      return group.key
    }
  }
  return 'other'
}

export function hairKeyTags(tags: readonly string[]): string[] {
  const bangs = HAIR_TAG_GROUPS.find((group) => group.key === 'bangs')?.tags
  const curl = HAIR_TAG_GROUPS.find((group) => group.key === 'curl')?.tags
  const bang =
    tags.find((tag) => bangs?.includes(tag)) ??
    tags.find((tag) => ['中分', '侧分', '微分'].includes(tag))
  const curlTag = tags.find((tag) => curl?.includes(tag))
  return [primaryHairLength(tags)?.tag, bang, curlTag].filter(
    (tag): tag is string => tag !== undefined
  )
}
