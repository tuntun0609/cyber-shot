import type { Category } from '@/lib/catalog/view'

export type Lang = 'zh' | 'en'

export interface Bilingual {
  en: string
  zh: string
}

export interface FieldOption {
  id: string
  // 界面显示的中文名；输出时使用 text
  label: string
  text: Bilingual
}

interface FieldBase {
  key: string
  label: string
  // 自然语言输出时包裹选中值，{v} 为占位符
  template?: Bilingual
}

export interface ChoiceField extends FieldBase {
  defaultValue?: readonly string[]
  multiple?: boolean
  options: readonly FieldOption[]
  type?: 'choice'
}

export interface NumberField extends FieldBase {
  min: number
  singularTemplate?: Partial<Bilingual>
  // 按钮和方向键的增量，不限制手动输入。
  step: number
  type: 'number'
  unit: string
}

export type PromptField = ChoiceField | NumberField

export function readFieldNumber(field: NumberField, value: unknown) {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value
  return typeof n === 'number' && Number.isFinite(n) && n >= field.min
    ? n
    : undefined
}

export interface PromptSection {
  catalog?: Category
  extraPlaceholder: string
  fields: readonly PromptField[]
  jsonKey: string
  key: string
  label: Bilingual
  referencePrompts?: readonly { label: string; text: string; en: string }[]
}

function option(id: string, zh: string, en: string, label = zh): FieldOption {
  return { id, label, text: { en, zh } }
}

const IMAGE_ROLES = [
  option('identity', '身份参考', 'identity reference'),
  option('pose', '姿势参考', 'pose reference'),
  option('outfit', '服装参考', 'outfit reference'),
  option('style', '风格参考', 'style reference'),
  option('composition', '构图参考', 'composition reference'),
]

function imageSlot(index: number): ChoiceField {
  return {
    key: `image${index}`,
    label: `图 ${index}`,
    options: IMAGE_ROLES,
    template: {
      en: `use Image ${index} as the {v}`,
      zh: `图 ${index} 作为{v}`,
    },
  }
}

export const SECTIONS = [
  {
    extraPlaceholder: '例如：只参考图 1 的五官，不要沿用它的光线和背景',
    fields: [imageSlot(1), imageSlot(2), imageSlot(3)],
    jsonKey: 'reference',
    key: 'reference',
    label: { en: 'Reference images', zh: '参考图' },
  },
  {
    extraPlaceholder: '例如：身高约 170 cm',
    fields: [
      {
        key: 'gender',
        label: '性别',
        options: [
          option('female', '女性', 'female', '女'),
          option('male', '男性', 'male', '男'),
          option('any', '性别不限', 'any gender', '不限'),
        ],
      },
      {
        key: 'age',
        label: '年龄',
        min: 0,
        singularTemplate: { en: '{v} year old' },
        step: 5,
        template: { en: '{v} years old', zh: '{v} 岁' },
        type: 'number',
        unit: '岁',
      },
    ],
    jsonKey: 'subject',
    key: 'subject',
    label: { en: 'Subject', zh: '主体' },
    referencePrompts: [
      {
        label: '清甜',
        text: '气质清甜亲切。',
        en: 'A sweet, approachable presence.',
      },
      {
        label: '清冷',
        text: '气质清冷沉静。',
        en: 'A cool, composed presence.',
      },
      {
        label: '温柔',
        text: '气质温柔恬静。',
        en: 'A gentle, tranquil presence.',
      },
      {
        label: '明艳',
        text: '气质明艳大方。',
        en: 'A radiant, confident presence.',
      },
      {
        label: '自然',
        text: '气质自然随和。',
        en: 'A natural, easygoing presence.',
      },
      {
        label: '知性',
        text: '气质知性优雅。',
        en: 'An intellectual, elegant presence.',
      },
      {
        label: '灵动',
        text: '气质活泼灵动。',
        en: 'A lively, playful presence.',
      },
      {
        label: '古典',
        text: '气质古典含蓄。',
        en: 'A classical, understated presence.',
      },
      {
        label: '梦幻',
        text: '气质空灵，如梦似幻。',
        en: 'An ethereal, dreamlike presence.',
      },
      {
        label: '酷飒',
        text: '气质洒脱，英气十足。',
        en: 'A bold, free-spirited presence.',
      },
      {
        label: '慵懒',
        text: '气质慵懒自在。',
        en: 'A relaxed, unhurried presence.',
      },
      {
        label: '成熟',
        text: '气质沉稳从容。',
        en: 'A mature, self-assured presence.',
      },
    ],
  },
  {
    catalog: 'hair',
    extraPlaceholder: '例如：耳侧有几缕碎发，发尾微微外翻',
    fields: [
      {
        key: 'color',
        label: '发色',
        options: [
          option('black', '自然黑', 'natural black'),
          option('dark-brown', '深棕', 'dark brown'),
          option('chestnut', '栗棕', 'chestnut brown'),
          option('blonde', '金', 'blonde', '金色'),
          option('grey', '灰', 'grey', '灰色'),
          option('auburn', '红棕', 'auburn'),
        ],
        template: { en: '{v} hair', zh: '{v}发色' },
      },
    ],
    jsonKey: 'hair',
    key: 'hair',
    label: { en: 'Hair', zh: '发型' },
  },
  {
    extraPlaceholder: '例如：淡桃色腮红，水润裸色唇',
    fields: [
      {
        key: 'style',
        label: '妆容风格',
        options: [
          option('bare', '素颜感妆容', 'no-makeup look', '素颜感'),
          option('everyday', '清透日常妆', 'fresh everyday makeup', '清透日常'),
          option('editorial', '编辑妆', 'editorial makeup'),
          option('glam', '浓妆', 'full glam makeup'),
        ],
      },
      {
        key: 'skin',
        label: '皮肤状态',
        multiple: true,
        options: [
          option(
            'fine-pores-cheeks',
            '两颊可见细小毛孔',
            'fine pores visible on the cheeks'
          ),
          option('pores', '保留毛孔', 'visible pores'),
          option(
            'texture',
            '真实皮肤纹理',
            'realistic skin texture',
            '真实纹理'
          ),
          option(
            'fine-skin-texture',
            '保留细微肤纹',
            'preserve fine skin texture'
          ),
          option(
            'shadow-skin-texture',
            '暗部仍有肤纹',
            'skin texture remains visible in the shadows'
          ),
          option('no-smoothing', '不磨皮', 'no skin smoothing'),
          option('freckles', '雀斑', 'freckles'),
          option(
            'jaw-peach-fuzz',
            '下颌带淡淡绒毛',
            'a faint layer of peach fuzz along the jawline'
          ),
          option(
            'nose-subtle-shine',
            '鼻尖微亮',
            'a subtle shine on the tip of the nose'
          ),
          option(
            'lower-lip-moisture',
            '下唇中央一点水光',
            'a touch of moisture at the center of the lower lip'
          ),
          option(
            'cheeks-natural-matte',
            '两颊自然哑光',
            'naturally matte cheeks'
          ),
          option(
            'forehead-cheeks-soft-matte',
            '额头与面颊呈柔和哑光',
            'a soft matte finish across the forehead and cheeks'
          ),
          option(
            'pink-complexion',
            '肤色透淡粉',
            'a subtle pink translucency in the complexion'
          ),
          option(
            'warm-apricot-skin',
            '皮肤呈暖杏色',
            'skin with a warm apricot tone'
          ),
          option(
            'preserve-original-skin-tone',
            '保留原本肤色',
            'preserve the original skin tone'
          ),
          option('natural-skin-tone', '肤色自然', 'a natural skin tone'),
        ],
      },
    ],
    jsonKey: 'makeup',
    key: 'makeup',
    label: { en: 'Makeup & skin', zh: '妆容皮肤' },
  },
  {
    extraPlaceholder: '例如：深灰色羊毛西装外套，白色真丝内搭，领口平整',
    fields: [],
    jsonKey: 'outfit',
    key: 'outfit',
    label: { en: 'Outfit', zh: '服装' },
  },
  {
    extraPlaceholder: '例如：细金项链叠戴，银色细框眼镜',
    fields: [
      {
        key: 'items',
        label: '配饰',
        multiple: true,
        options: [
          option('glasses', '眼镜', 'glasses'),
          option('earrings', '耳环', 'earrings'),
          option('necklace', '项链', 'necklace'),
          option('rings', '戒指', 'rings'),
          option('watch', '手表', 'wristwatch'),
          option('hat', '帽子', 'hat'),
        ],
      },
    ],
    jsonKey: 'accessories',
    key: 'accessories',
    label: { en: 'Accessories', zh: '配饰' },
  },
  {
    extraPlaceholder: '例如：眉毛微微上扬，眼睑放松',
    fields: [
      {
        key: 'gaze',
        label: '视线',
        options: [
          option('camera', '眼睛看向镜头', 'looking into the camera', '看镜头'),
          option('off', '看向画外', 'looking off-camera'),
          option('down', '低头向下看', 'looking down', '低头'),
          option('closed', '闭眼', 'eyes closed'),
        ],
      },
      {
        key: 'mouth',
        label: '嘴部',
        options: [
          option(
            'closed',
            '嘴唇自然闭合',
            'lips relaxed and closed',
            '自然闭合'
          ),
          option(
            'smile',
            '嘴角自然上扬、不露齿',
            'closed-mouth smile',
            '微笑不露齿'
          ),
          option('teeth', '露齿笑', 'smiling with teeth'),
          option('parted', '嘴唇微张', 'lips slightly parted', '微张'),
        ],
      },
    ],
    jsonKey: 'expression',
    key: 'expression',
    label: { en: 'Expression & gaze', zh: '表情视线' },
  },
  {
    catalog: 'pose',
    extraPlaceholder: '例如：右手轻扶下巴，左手自然垂放',
    fields: [
      {
        key: 'orientation',
        label: '身体朝向',
        options: [
          option(
            'facing',
            '身体正对镜头',
            'body facing the camera',
            '正对镜头'
          ),
          option('slight', '身体微侧', 'body slightly turned', '微侧身'),
          option('side', '身体侧对镜头', 'body in side profile', '侧身'),
          option('back', '背对镜头', 'back to the camera'),
        ],
      },
    ],
    jsonKey: 'pose',
    key: 'pose',
    label: { en: 'Pose', zh: '姿势' },
  },
  {
    extraPlaceholder: '例如：取景到腰部，画面下缘不要截断手腕',
    fields: [
      {
        key: 'shot',
        label: '景别',
        options: [
          option('close-up', '面部特写', 'close-up', '特写'),
          option('head-shoulders', '头肩构图', 'head-and-shoulders', '头肩'),
          option('bust', '胸部以上半身', 'bust shot', '胸像'),
          option('waist', '腰部以上半身', 'waist-up shot', '半身'),
          option('knee', '膝盖以上七分身', 'knee-up shot', '七分身'),
          option('full', '全身', 'full-body shot'),
          option('environmental', '环境人像', 'environmental portrait'),
        ],
      },
      {
        key: 'angle',
        label: '头部角度',
        options: [
          option('front', '头部正面', 'frontal face', '正面'),
          option('three-quarter', '3/4 侧脸', 'three-quarter view', '3/4 侧'),
          option('profile', '侧脸', 'profile view', '侧面'),
          option('back', '背面', 'back view'),
        ],
      },
      {
        key: 'height',
        label: '机位高度',
        options: [
          option('eye', '平视机位', 'eye-level camera', '平视'),
          option('high', '俯拍', 'high-angle shot'),
          option('low', '仰拍', 'low-angle shot'),
        ],
      },
    ],
    jsonKey: 'framing',
    key: 'framing',
    label: { en: 'Framing', zh: '取景' },
  },
  {
    extraPlaceholder: '例如：让双眼落在上方三分线上，右上角留给标题',
    fields: [
      {
        key: 'position',
        label: '主体位置',
        options: [
          option('center', '人物居中', 'subject centered in the frame', '居中'),
          option(
            'left',
            '人物位于画面左侧',
            'subject on the left of the frame',
            '偏左'
          ),
          option(
            'right',
            '人物位于画面右侧',
            'subject on the right of the frame',
            '偏右'
          ),
        ],
      },
      {
        key: 'technique',
        label: '构图手法',
        options: [
          option('thirds', '三分法构图', 'rule of thirds', '三分法'),
          option('symmetry', '对称构图', 'symmetrical composition', '对称'),
          option('diagonal', '对角线构图', 'diagonal composition', '对角线'),
          option(
            'leading-lines',
            '引导线指向人物',
            'leading lines toward the subject',
            '引导线'
          ),
          option(
            'frame-within-frame',
            '用前景框住人物',
            'foreground elements framing the subject',
            '框中框'
          ),
        ],
      },
      {
        key: 'negative_space',
        label: '画面留白',
        options: [
          option('left', '画面左侧留白', 'negative space on the left', '左侧'),
          option(
            'right',
            '画面右侧留白',
            'negative space on the right',
            '右侧'
          ),
          option(
            'above',
            '人物上方留白',
            'negative space above the subject',
            '上方'
          ),
          option(
            'gaze',
            '在人物视线前方留白',
            'open space in the direction of the gaze',
            '视线前方'
          ),
        ],
      },
    ],
    jsonKey: 'composition',
    key: 'composition',
    label: { en: 'Composition', zh: '构图' },
  },
  {
    extraPlaceholder: '例如：右侧反光板轻微补光，下颌下方有淡淡阴影',
    fields: [
      {
        key: 'source',
        label: '光源',
        options: [
          option('window', '窗光', 'window light'),
          option('softbox', '大柔光箱', 'large softbox', '柔光箱'),
          option('daylight', '自然日光', 'natural daylight'),
          option('golden', '黄金时刻阳光', 'golden hour sunlight', '黄金时刻'),
          option('neon', '夜景霓虹灯光', 'neon night lights', '夜景霓虹'),
          option('flash', '直打闪光灯', 'direct flash', '闪光灯'),
        ],
      },
      {
        key: 'direction',
        label: '方向',
        options: [
          option('front', '正面光', 'front lighting', '正面'),
          option(
            'front-side',
            '主光位于左前方 45°',
            'key light 45 degrees to the front left',
            '45° 侧前'
          ),
          option('side', '侧光', 'side lighting'),
          option('back', '逆光', 'backlighting'),
          option('top', '顶光', 'top lighting'),
        ],
      },
      {
        key: 'quality',
        label: '光质',
        options: [
          option(
            'soft',
            '光线柔和、明暗过渡平缓',
            'soft, diffused light',
            '柔'
          ),
          option(
            'hard',
            '硬光、阴影边缘清晰',
            'hard light with crisp shadows',
            '硬'
          ),
        ],
      },
      {
        key: 'details',
        label: '光线效果',
        multiple: true,
        options: [
          option('soft-window-light', '柔和窗光', 'soft window light'),
          option('bright-window-light', '明亮窗光', 'bright window light'),
          option(
            'front-side-soft-light',
            '侧前方柔光',
            'soft light from the front side'
          ),
          option(
            'warm-white-light-face-side',
            '脸侧落着暖白光',
            'warm white light falling on the side of the face'
          ),
          option(
            'soft-white-light-face',
            '柔白光照脸',
            'soft white light illuminating the face'
          ),
          option(
            'afternoon-side-backlight',
            '午后侧逆光',
            'afternoon side backlight'
          ),
          option(
            'cheek-light-gradient',
            '脸颊明暗渐变',
            'a gentle light-and-shadow gradient across the cheeks'
          ),
          option(
            'shadow-side-cool-grey',
            '背光侧偏青灰',
            'a cool blue-grey cast on the shaded side'
          ),
          option(
            'golden-hair-edges',
            '发丝边缘透金',
            'golden light along the edges of the hair'
          ),
          option(
            'neon-hair-tips',
            '霓虹勾亮发梢',
            'neon light tracing the tips of the hair'
          ),
          option(
            'catchlight',
            '眼睛里有自然眼神光',
            'natural catchlights in the eyes',
            '眼神光'
          ),
        ],
      },
    ],
    jsonKey: 'lighting',
    key: 'lighting',
    label: { en: 'Lighting', zh: '光线' },
  },
  {
    extraPlaceholder: '例如：浅灰色背景由中心向边缘轻微渐暗，不要出现任何物体',
    fields: [
      {
        key: 'type',
        label: '类型',
        options: [
          option('solid', '纯色背景', 'plain solid backdrop', '纯色'),
          option('gradient', '渐变背景', 'gradient backdrop', '渐变'),
          option('indoor', '室内场景', 'indoor setting', '室内'),
          option('street', '街景', 'street scene'),
          option('nature', '户外自然风景', 'outdoor nature scene', '自然'),
        ],
      },
      {
        key: 'blur',
        label: '虚化',
        options: [
          option('none', '背景清晰', 'background in focus', '无'),
          option(
            'slight',
            '背景轻微虚化',
            'slightly blurred background',
            '轻微'
          ),
          option(
            'strong',
            '背景强烈虚化',
            'heavily blurred background with bokeh',
            '强'
          ),
        ],
      },
      {
        key: 'details',
        label: '环境细节',
        multiple: true,
        options: [
          option(
            'deep-green-tree-shadows',
            '树影深绿',
            'deep green tree shadows'
          ),
        ],
      },
    ],
    jsonKey: 'background',
    key: 'background',
    label: { en: 'Background', zh: '背景' },
  },
  {
    extraPlaceholder: '例如：安静、克制的高级感',
    fields: [
      {
        key: 'style',
        label: '风格',
        options: [
          option('realistic', '写实摄影', 'realistic photography'),
          option('film', '胶片感', 'film photography look'),
          option('editorial', '时尚大片', 'fashion editorial'),
          option('japanese', '日系清新', 'airy Japanese style'),
          option('cinematic', '电影感', 'cinematic look'),
        ],
      },
      {
        key: 'tone',
        label: '色调',
        options: [
          option('warm', '暖色调', 'warm tones', '暖'),
          option('cool', '冷色调', 'cool tones', '冷'),
          option('neutral', '中性色调', 'neutral tones', '中性'),
          option('muted', '低饱和色彩', 'muted, desaturated colors', '低饱和'),
        ],
      },
    ],
    jsonKey: 'style',
    key: 'style',
    label: { en: 'Style & mood', zh: '氛围风格' },
  },
  {
    extraPlaceholder: '例如：全画幅相机，ISO 200，日光白平衡',
    fields: [
      {
        key: 'focal',
        label: '焦段',
        options: ['35', '50', '85', '135'].map((mm) =>
          option(mm, `${mm}mm 镜头`, `${mm}mm lens`, `${mm}mm`)
        ),
      },
      {
        key: 'aperture',
        label: '光圈',
        options: ['1.4', '2', '2.8', '4', '8'].map((f) =>
          option(f, `f/${f}`, `f/${f}`)
        ),
      },
      {
        defaultValue: ['eye'],
        key: 'focus',
        label: '对焦点',
        options: [
          option(
            'eye',
            '对焦在最近的眼睛',
            'focus on the nearest eye',
            '最近的眼睛'
          ),
          option('face', '对焦在面部', 'focus on the face', '面部'),
          option('figure', '整个人物清晰', 'whole figure in focus', '整个人物'),
        ],
      },
    ],
    jsonKey: 'camera',
    key: 'camera',
    label: { en: 'Camera', zh: '技术参数' },
  },
  {
    extraPlaceholder: '例如：竖版，适合手机全屏',
    fields: [
      {
        key: 'ratio',
        label: '比例',
        options: ['1:1', '3:4', '4:5', '2:3', '9:16', '16:9'].map((ratio) =>
          option(ratio, ratio, ratio)
        ),
      },
    ],
    jsonKey: 'aspect_ratio',
    key: 'aspect',
    label: { en: 'Aspect ratio', zh: '画幅' },
  },
  {
    extraPlaceholder: '例如：夸张假笑、过曝高光',
    fields: [
      {
        defaultValue: ['plastic', 'retouch', 'distorted', 'fingers'],
        key: 'terms',
        label: '常见问题',
        multiple: true,
        options: [
          option('plastic', '塑料皮肤', 'plastic-looking skin'),
          option('influencer', '网红脸', 'generic influencer face'),
          option('retouch', '过度美颜', 'over-retouched skin'),
          option('distorted', '五官变形', 'distorted facial features'),
          option('fingers', '多余手指', 'extra fingers'),
          option('limbs', '多余肢体', 'extra limbs'),
          option(
            'perspective-proportions',
            '透视导致人体比例失衡',
            'body proportions distorted by exaggerated perspective'
          ),
          option(
            'oversized-hands-feet',
            '靠近镜头的手脚异常放大',
            'disproportionately large hands or feet near the camera',
            '近处手脚过大'
          ),
          option(
            'limb-foreshortening',
            '四肢透视缩短过度',
            'excessive foreshortening of the limbs'
          ),
          option(
            'edge-stretch',
            '画面边缘的肢体被异常拉长',
            'limbs unnaturally stretched at the edges of the frame',
            '边缘肢体拉长'
          ),
          option('watermark', '文字水印', 'text or watermark'),
          option('clutter', '背景杂物', 'cluttered background'),
        ],
      },
    ],
    jsonKey: 'negative_prompt',
    key: 'negative',
    label: { en: 'Negative prompt', zh: '负面词' },
  },
  {
    extraPlaceholder: '其他张数可不选预设，直接填写，例如：一次生成 12 张图片',
    fields: [
      {
        key: 'count',
        label: '每次生成',
        options: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) =>
          option(
            String(count),
            `${count} 张图片`,
            count === 1 ? '1 image' : `${count} images`,
            `${count} 张`
          )
        ),
        template: { en: 'generate {v} in one batch', zh: '一次生成 {v}' },
      },
    ],
    jsonKey: 'generation',
    key: 'generation',
    label: { en: 'Image count', zh: '生成张数' },
  },
] as const satisfies readonly PromptSection[]

export type SectionKey = (typeof SECTIONS)[number]['key']
