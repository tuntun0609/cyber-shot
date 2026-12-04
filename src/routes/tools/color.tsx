import { createFileRoute } from '@tanstack/react-router'
import { ColorTool } from '@/components/color/color-tool'
import { canonicalLinks } from '@/lib/canonical'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

export const Route = createFileRoute('/tools/color')({
  component: ColorTool,
  head: () => ({
    links: canonicalLinks('tools', 'color'),
    meta: pageMeta(
      m.color_tool_color_analysis(),
      m.color_analyze_colors_lab_hue_and_chroma_and_tona()
    ),
  }),
})
