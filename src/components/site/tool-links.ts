import { ApertureIcon, PaletteIcon, WandSparklesIcon } from 'lucide-react'
import * as m from '@/paraglide/messages'

export const TOOL_LINKS = [
  {
    get description() {
      return m.tool_links_extract_dominant_colors_and_compare_hue_ch()
    },
    icon: PaletteIcon,
    get summary() {
      return m.tool_links_explore_the_colors_and_tones_of_a_referenc()
    },
    get title() {
      return m.color_tool_color_analysis()
    },
    to: '/tools/color',
  },
  {
    get description() {
      return m.tool_links_build_chinese_or_english_portrait_prompts_()
    },
    icon: WandSparklesIcon,
    get summary() {
      return m.tool_links_combine_references_into_chinese_or_english()
    },
    get title() {
      return m.prompt_tool_prompt_builder()
    },
    to: '/tools/prompt',
  },
  {
    get description() {
      return m.tool_links_compare_focal_length_aperture_and_focus_to()
    },
    icon: ApertureIcon,
    get summary() {
      return m.tool_links_compare_focal_length_aperture_and_focus()
    },
    get title() {
      return m.lens_tool_lens_comparison()
    },
    to: '/tools/lens',
  },
] as const
