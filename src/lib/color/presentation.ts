import * as m from '@/paraglide/messages'
import { labToRgb, rgbToHex } from './color-space'
import type { AnalysisSettings, ColorAnalysis, PaletteColor } from './types'

export function percent(value: number): string {
  if (value > 0 && value < 0.1) {
    return '<0.1%'
  }
  return `${value.toFixed(1)}%`
}

export const WHEEL_CENTER = 160
export const WHEEL_RADIUS = 126
export const WHEEL_MAX_CHROMA = 140
export const WHEEL_RINGS = [35, 70, 105, 140]
export const WHEEL_COLORS = Array.from({ length: 120 }, (_, i) => {
  const angle = (i * Math.PI) / 60
  return rgbToHex(
    labToRgb({ l: 65, a: 45 * Math.cos(angle), b: 45 * Math.sin(angle) })
  )
})

export function wheelPoint(color: PaletteColor) {
  return {
    x: WHEEL_CENTER + (color.lab.a / WHEEL_MAX_CHROMA) * WHEEL_RADIUS,
    y: WHEEL_CENTER - (color.lab.b / WHEEL_MAX_CHROMA) * WHEEL_RADIUS,
    radius: 30 * Math.sqrt(color.percentage / 100),
  }
}

export function explanations(
  analysis: ColorAnalysis,
  settings: AnalysisSettings,
  portrait: boolean,
  selected: boolean
): { title: string; body: string }[] {
  if (!analysis.effectivePixels) {
    return [
      {
        title: m.presentation_no_pixels_to_analyze(),
        body: m.presentation_this_area_is_transparent_try_another_image(),
      },
    ]
  }
  const [dominant] = analysis.palette
  const topHues = [...analysis.hueHistogram].sort((a, b) => b - a)
  const items = [
    {
      title: m.presentation_relative_areas_of_colors(),
      body: m.presentation_the_largest_color_is_at_about_chromatic_pi({
        v0: String(dominant.hex),
        v1: String(percent(dominant.percentage)),
        v2: String(settings.neutralChroma),
        v3: String(percent(analysis.chromaticPercentage)),
        v4: String(settings.highChroma),
        v5: String(percent(analysis.highChromaPercentage)),
      }),
    },
    {
      title: m.presentation_hue_concentration(),
      body: analysis.chromaticPercentage
        ? m.presentation_the_two_most_populated_30_hue_bins_cover_o({
            v0: String(percent(topHues[0] + topHues[1])),
          })
        : m.presentation_no_clear_chromatic_pixels_at_this_threshol(),
    },
    {
      title: m.presentation_tonal_range_and_structure(),
      body: m.presentation_mean_l_is_the_middle_90_spans_counts_do_no({
        v0: String(analysis.lightness.mean.toFixed(1)),
        v1: String(analysis.lightness.p05),
        v2: String(analysis.lightness.p95),
      }),
    },
  ]
  if (portrait) {
    items.push({
      title: selected
        ? m.presentation_portrait_notes_selection()
        : m.presentation_portrait_notes_full_image(),
      body: selected
        ? m.presentation_mean_c_in_the_selection_is_for_skin_compar({
            v0: String(analysis.meanChroma.toFixed(1)),
          })
        : m.presentation_measure_skin_clothing_or_background_separa(),
    })
  }
  return items
}
