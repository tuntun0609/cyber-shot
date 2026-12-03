import { createFileRoute } from '@tanstack/react-router'
import { ColorTool } from '@/components/color/color-tool'
import { canonicalLink } from '@/lib/canonical'

export const Route = createFileRoute('/tools/color')({
  component: ColorTool,
  head: () => ({
    links: [canonicalLink('tools', 'color')],
    meta: [
      { title: '色彩分析 · cyber-shot' },
      {
        name: 'description',
        content:
          '在浏览器本地提取图片主色、分析 Lab 色相和彩度、检查明暗块面，支持局部框选、双图对照与报告下载。',
      },
    ],
  }),
})
