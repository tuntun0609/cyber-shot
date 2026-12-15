import type { BrowseCategory, BrowseItemView } from './view'

// 首页只保存展示信息。更换精选或撤下案例时同步更新这里。
export type HomeItem = Pick<
  BrowseItemView,
  'id' | 'name' | 'names' | 'category'
>
export type HomeCard = HomeItem &
  Pick<BrowseItemView, 'thumbSrc' | 'thumbAspectRatio'> & {
    thumbHasSideFill?: boolean
  }
export interface HomePortrait {
  imageSrc: string
  item: HomeItem
}

function image(file: string) {
  return `https://img.portraitbase.cc/portraitbase/${file}`
}

function portrait(
  id: number,
  name: string,
  en: string,
  ja: string,
  file: string
): HomePortrait {
  return {
    imageSrc: image(file),
    item: { category: 'hair', id, name, names: { en, ja } },
  }
}

function card(
  category: BrowseCategory,
  id: number,
  name: string,
  en: string,
  ja: string,
  file: string
): HomeCard {
  return {
    category,
    id,
    name,
    names: { en, ja },
    thumbAspectRatio: category === 'hair' ? 0.5 : 0.75,
    thumbSrc: image(file),
  }
}

// 从弧形画廊中心向右排列，末尾几张环绕到中心左侧。
export const gallery = [
  portrait(
    80,
    '短发半扎小马尾',
    'Short hair with a half-up mini ponytail',
    'ショートヘアのハーフアップミニポニー',
    '67c64a9d-37b4-4b51-88af-dbdf29237760.webp'
  ),
  portrait(
    106,
    '侧分露耳短发',
    'Side-Parted Ear-Tucked Short Hair',
    'サイドパートの耳かけショート',
    '3807e36f-edae-4f0d-8ae1-d1a6de1424e6.webp'
  ),
  portrait(
    64,
    '双子星编发',
    'Twin-star braided pigtails',
    'ツインスター風の編み込みツインテール',
    '84f7484f-7596-4b25-b375-fbd009e8f09f.webp'
  ),
  portrait(
    2,
    '轻薄齐刘海齐颈波波头',
    'Neck-length bob with wispy straight-across bangs',
    '薄めのぱっつん前髪の首元ボブ',
    'df761b3d-1b10-4832-b28e-af573fc4684d.webp'
  ),
  portrait(
    59,
    '姬发式长直发',
    'Long straight hime cut',
    '姫カットのストレートロング',
    '46cebe19-fa62-4c83-bb8b-79cbb6447e66.png'
  ),
  portrait(
    111,
    '贴颊外翘短狼尾',
    'Cheek-Framing Short Wolf Cut with Flicked Ends',
    '頬に沿う外ハネショートウルフ',
    'c61d1758-7055-4716-8eed-1495b22d58be.webp'
  ),
  portrait(
    22,
    '木马卷',
    'Voluminous carousel curls',
    '立体感のある大きめカール',
    'b8adc886-5ccd-4bff-8708-be16c6fa2039.webp'
  ),
  portrait(
    33,
    '日系中长层次狼尾',
    'Japanese-style mid-length layered wolf cut',
    '日本風のミディアムレイヤーウルフ',
    '163f1e32-286f-4581-9553-9344098ac761.webp'
  ),
  portrait(
    66,
    '微卷小精灵编发',
    'Soft waves with elfin side braids',
    'ゆるいウェーブに合わせた妖精風のサイド編み',
    'b37001a1-2fc4-4f49-ba62-5b5a4f4f5b80.webp'
  ),
  portrait(
    95,
    '薄齐刘海贴颊长卷发',
    'Long face-framing waves with wispy straight-across bangs',
    '薄めのぱっつん前髪と頬に沿うロングウェーブ',
    '737abfca-c571-419d-99ef-511999d26534.webp'
  ),
]

// 首页案例与发型三视图共用同一条素材的名称和编号。
function hairReference(id: number, file: string): HomeCard {
  const match = gallery.find((entry) => entry.item.id === id)
  if (!match) {
    throw new Error(`Missing homepage portrait for hair ${id}`)
  }
  return { ...match.item, thumbAspectRatio: 0.5, thumbSrc: image(file) }
}

const hairReferences: HomeCard[] = [
  {
    ...hairReference(33, '7b04a5c1-c0b0-4838-826c-a01d7c58e546.webp'),
    // 这张旧缩略图把 1:2 的正面图用模糊侧边补成了 4:5。
    thumbAspectRatio: 4 / 5,
    thumbHasSideFill: true,
  },
  hairReference(59, '47236577-0c91-4a89-9af0-c128e811af74.webp'),
  hairReference(111, '3b59d192-b6e8-49c4-abf6-84ce7d5ecad0.webp'),
  hairReference(66, '0748ff84-e5cc-437e-ac3a-e3561068b0a2.webp'),
]

export const libraries = {
  hair: { items: hairReferences },
  pose: {
    items: [
      card(
        'pose',
        49,
        '单手扶胯转体站姿',
        'Standing with torso turned and one hand on the hip',
        '体をひねり、片手を腰に当てて立つ',
        'a52dd9f8-8da2-47c7-916f-b4c68fd3b1ca.webp'
      ),
      card(
        'pose',
        39,
        '侧倾双手比心站姿',
        'Standing side lean with a two-handed heart',
        '横に傾いて立ち、両手でハートを作る',
        'a2e840d1-af69-4255-9f0f-f72dfc18aacb.webp'
      ),
      card(
        'pose',
        55,
        '侧坐屈膝单臂支撑姿',
        'Sitting sideways with bent knees, propped on one arm',
        '膝を曲げて横向きに座り、片腕で体を支える',
        '91bbeca6-7c08-4207-8ccf-fa881679d0d0.webp'
      ),
      card(
        'pose',
        136,
        '俯拍仰面扶头近景',
        'Overhead portrait with hand on crown',
        '頭に手を添えて仰ぐ俯瞰のクローズアップ',
        'f8edc58d-255d-4743-b736-c8fd69022baa.webp'
      ),
    ],
  },
}

export const colorSample = {
  imageSrc:
    gallery.find(({ item }) => item.id === 106)?.imageSrc ??
    gallery[0].imageSrc,
  palette: ['#191310', '#6D1E1E', '#9A6855', '#B98E76', '#CCA58F', '#E9DBD4'],
}

export const lensSamples = [
  { label: '24mm', src: image('lens/focal-24mm-b1aa98df.webp') },
  { label: '85mm', src: image('lens/focal-85mm-7aff4f61.webp') },
]

export const titlePhotos = [
  ...gallery.map(({ imageSrc, item }) => ({
    id: item.id,
    imageSrc,
    pose: false,
  })),
  ...libraries.pose.items.map(({ id, thumbSrc }) => ({
    id,
    imageSrc: thumbSrc,
    pose: true,
  })),
  {
    id: 36,
    imageSrc: image('147c55d5-796d-4f54-b5b6-acbe67ab8b8d.webp'),
    pose: true,
  },
  {
    id: 46,
    imageSrc: image('5d1e23f7-a0c0-46b8-945b-f50bdebcb32e.webp'),
    pose: true,
  },
]
