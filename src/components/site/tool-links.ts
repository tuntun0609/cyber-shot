import { ApertureIcon, PaletteIcon, WandSparklesIcon } from 'lucide-react'

export const TOOL_LINKS = [
  {
    description: '提取图片主色，对照色相、彩度与明暗块面。图片仅在本机处理。',
    icon: PaletteIcon,
    summary: '提取参考图的主色与明暗层次',
    title: '色彩分析',
    to: '/tools/color',
  },
  {
    description:
      '按主体、取景、光线、镜头等构成逐块填写，拼出中英文人物提示词。',
    icon: WandSparklesIcon,
    summary: '组合素材，编写中英文提示词',
    title: '提示词构建',
    to: '/tools/prompt',
  },
  {
    description: '焦段、光圈、对焦逐项对比，看清每个参数对人像画面的影响。',
    icon: ApertureIcon,
    summary: '比较焦段、光圈与对焦效果',
    title: '镜头参数对比',
    to: '/tools/lens',
  },
] as const
