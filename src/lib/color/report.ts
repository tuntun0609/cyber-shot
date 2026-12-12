import { canvasBlob } from '@/lib/canvas'
import { SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { canvasContext, previewCanvas } from './image'
import {
  explanations,
  percent,
  WHEEL_COLORS,
  WHEEL_MAX_CHROMA,
  WHEEL_RADIUS,
  WHEEL_RINGS,
  wheelPoint,
} from './presentation'
import type {
  AnalysisResult,
  AnalysisSettings,
  ColorAnalysis,
  PaletteColor,
  Region,
  SourceImage,
} from './types'

export interface ReportItem {
  label: 'A' | 'B'
  region: Region | null
  result: AnalysisResult
  source: SourceImage
}

const INK = '#17181A'
const MUTED = '#6F6E68'
const BORDER = '#E3E3DF'
const PAPER = '#FFFFFF'
const SURFACE = '#F7F7F6'
const FONT = '"PingFang SC", "Microsoft YaHei", sans-serif'
const COLUMN_WIDTH = 680

export function createReportData(
  items: ReportItem[],
  settings: AnalysisSettings,
  portrait: boolean
) {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    mode: portrait ? 'portrait' : 'general',
    settings,
    method: {
      colorSpace: 'sRGB → CIE Lab (D65)',
      palette: '5-bit RGB bins, deterministic alpha-weighted Lab k-means',
      palettePercentageDenominator: 'all alpha-weighted pixels in scope',
      chromaticPalette: 'cluster pixels with C* >= neutralChroma separately',
      hueHistogram: '12 bins of 30 degrees, percentage of chromatic pixels',
      transparency: 'zero alpha excluded; other pixels weighted by alpha',
      sampling:
        'browser sRGB canvas, oriented image, long edge at most 1280 px',
      lightnessPercentiles:
        'alpha-weighted, 1 L* bins, 5th and 95th percentile',
      grayscale: 'linear-luminance grayscale at 400 px long edge',
      regionCoordinates: 'normalized coordinates of the oriented image',
    },
    images: items.map(({ label, source, region, result }) => ({
      label,
      name: source.name,
      original: { width: source.originalWidth, height: source.originalHeight },
      analyzed: { width: source.width, height: source.height },
      selection: region,
      ...result,
      explanations: {
        full: explanations(result.full, settings, portrait, false),
        region: result.region
          ? explanations(result.region, settings, portrait, true)
          : null,
      },
    })),
  }
}

function text(
  ctx: CanvasRenderingContext2D,
  content: string,
  x: number,
  y: number,
  size = 14,
  color = INK,
  bold = false
) {
  ctx.font = `${bold ? 600 : 400} ${size}px ${FONT}`
  ctx.fillStyle = color
  ctx.fillText(content, x, y)
}

function wrappedText(
  ctx: CanvasRenderingContext2D,
  content: string,
  x: number,
  y: number,
  width: number,
  size = 13,
  color = MUTED
) {
  ctx.font = `400 ${size}px ${FONT}`
  ctx.fillStyle = color
  let line = ''
  let baseline = y
  for (const character of content) {
    if (ctx.measureText(line + character).width > width) {
      ctx.fillText(line, x, baseline)
      baseline += size * 1.6
      line = ''
    }
    line += character
  }
  ctx.fillText(line, x, baseline)
  return baseline + size * 1.6
}

function drawPalette(
  ctx: CanvasRenderingContext2D,
  colors: PaletteColor[],
  x: number,
  y: number,
  width: number
): number {
  if (!colors.length) {
    text(ctx, m.report_no_dominant_chromatic_color(), x, y + 18, 13, MUTED)
    return y + 40
  }
  const cell = width / 6
  for (let i = 0; i < colors.length; i += 1) {
    const color = colors[i]
    const left = x + (i % 6) * cell
    const top = y + Math.floor(i / 6) * 92
    ctx.fillStyle = color.hex
    ctx.fillRect(left, top, cell - 10, 35)
    ctx.strokeStyle = BORDER
    ctx.strokeRect(left, top, cell - 10, 35)
    text(ctx, color.hex, left, top + 55, 12)
    text(ctx, percent(color.percentage), left, top + 73, 12, MUTED)
  }
  return y + Math.ceil(colors.length / 6) * 92
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  analysis: ColorAnalysis,
  x: number,
  y: number
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = BORDER
  ctx.lineWidth = 1
  for (const value of WHEEL_RINGS) {
    ctx.beginPath()
    ctx.arc(160, 160, (value / WHEEL_MAX_CHROMA) * WHEEL_RADIUS, 0, Math.PI * 2)
    ctx.stroke()
    text(
      ctx,
      String(value),
      162 + (value / WHEEL_MAX_CHROMA) * WHEEL_RADIUS - 16,
      154,
      9,
      MUTED
    )
  }
  WHEEL_COLORS.forEach((color, i) => {
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = 5
    ctx.arc(160, 160, 134, -((i + 1) * Math.PI) / 60, -(i * Math.PI) / 60)
    ctx.stroke()
  })
  text(ctx, m.charts_b_yellow(), 140, 14, 10, MUTED)
  text(ctx, m.charts_b_blue(), 140, 315, 10, MUTED)
  text(ctx, m.charts_a_green(), 0, 309, 10, MUTED)
  text(ctx, m.charts_a_red(), 277, 309, 10, MUTED)
  for (const color of analysis.palette) {
    const point = wheelPoint(color)
    ctx.beginPath()
    ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2)
    ctx.fillStyle = color.hex
    ctx.fill()
    ctx.strokeStyle = PAPER
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  ctx.restore()
}

function drawDistribution(
  ctx: CanvasRenderingContext2D,
  analysis: ColorAnalysis,
  settings: AnalysisSettings,
  x: number,
  y: number,
  width: number
) {
  text(ctx, m.report_lightness_distribution_l(), x, y, 15, INK, true)
  const max = Math.max(1, ...analysis.lightness.histogram)
  analysis.lightness.histogram.forEach((value, i) => {
    const height = (value / max) * 80
    ctx.fillStyle = MUTED
    ctx.fillRect(x + (i * width) / 10, y + 100 - height, width / 10 - 5, height)
  })
  text(ctx, m.charts_0_dark(), x, y + 120, 11, MUTED)
  text(ctx, m.charts_light_100(), x + width - 40, y + 120, 11, MUTED)
  const rows = [
    m.report_shadows_midtones_highlights({
      v0: String(percent(analysis.lightness.darkPercentage)),
      v1: String(percent(analysis.lightness.midPercentage)),
      v2: String(percent(analysis.lightness.lightPercentage)),
    }),
    m.report_chromatic_c({
      v0: String(settings.neutralChroma),
      v1: String(percent(analysis.chromaticPercentage)),
    }),
    m.report_high_chroma_c({
      v0: String(settings.highChroma),
      v1: String(percent(analysis.highChromaPercentage)),
    }),
    m.report_mean_l_mean_c({
      v0: String(analysis.lightness.mean.toFixed(1)),
      v1: String(analysis.meanChroma.toFixed(1)),
    }),
    m.report_middle_90_l({
      v0: String(analysis.lightness.p05),
      v1: String(analysis.lightness.p95),
    }),
  ]
  rows.forEach((row, i) => {
    text(ctx, row, x, y + 158 + i * 27, 12)
  })
}

function drawPreviews(
  ctx: CanvasRenderingContext2D,
  item: ReportItem,
  region: Region | null,
  x: number,
  y: number,
  width: number
) {
  const cell = width / 2
  const kinds = ['original', 'gray'] as const
  const labels = [
    m.item_detail_original(),
    m.image_workspace_perceptual_grayscale(),
  ]
  kinds.forEach((kind, i) => {
    const preview = previewCanvas(item.source, region, kind)
    const ratio = Math.min((cell - 12) / preview.width, 210 / preview.height)
    const left = x + i * cell
    ctx.fillStyle = SURFACE
    ctx.fillRect(left, y, cell - 12, 210)
    ctx.drawImage(
      preview,
      left + (cell - 12 - preview.width * ratio) / 2,
      y + (210 - preview.height * ratio) / 2,
      preview.width * ratio,
      preview.height * ratio
    )
    text(ctx, labels[i], left, y + 232, 12, MUTED)
  })
}

function drawScope(
  ctx: CanvasRenderingContext2D,
  item: ReportItem,
  scope: 'full' | 'region',
  settings: AnalysisSettings,
  portrait: boolean,
  x: number,
  startY: number
): number {
  const analysis = item.result[scope]
  if (!analysis) {
    return startY
  }
  const width = COLUMN_WIDTH - 40
  const region = scope === 'region' ? item.region : null
  let y = startY
  text(
    ctx,
    region ? m.report_region_analysis() : m.report_full_image_analysis(),
    x,
    y,
    19,
    INK,
    true
  )
  y += 26
  if (region) {
    y = wrappedText(
      ctx,
      m.report_region_x_y_width_height({
        v0: String(percent(region.x * 100)),
        v1: String(percent(region.y * 100)),
        v2: String(percent(region.width * 100)),
        v3: String(percent(region.height * 100)),
      }),
      x,
      y,
      width
    )
  }
  drawPreviews(ctx, item, region, x, y, width)
  y += 270
  if (!analysis.effectivePixels) {
    text(
      ctx,
      m.report_this_area_is_completely_transparent_no_col(),
      x,
      y,
      14,
      MUTED
    )
    return y + 50
  }
  text(ctx, m.report_dominant_colors_full_palette(), x, y, 15, INK, true)
  y = drawPalette(ctx, analysis.palette, x, y + 18, width) + 15
  text(
    ctx,
    m.report_chromatic_colors_palette_c({ v0: String(settings.neutralChroma) }),
    x,
    y,
    15,
    INK,
    true
  )
  y = drawPalette(ctx, analysis.chromaticPalette, x, y + 18, width)
  text(
    ctx,
    m.report_both_shares_are_relative_to_all_effective_(),
    x,
    y + 4,
    12,
    MUTED
  )
  y += 43
  text(
    ctx,
    m.report_lab_hue_and_chroma_dot_area_indicates_shar(),
    x,
    y,
    14,
    INK,
    true
  )
  drawWheel(ctx, analysis, x, y + 14)
  drawDistribution(ctx, analysis, settings, x + 340, y + 30, width - 340)
  y += 355
  for (const itemExplanation of explanations(
    analysis,
    settings,
    portrait,
    Boolean(region)
  )) {
    text(ctx, itemExplanation.title, x, y, 14, INK, true)
    y = wrappedText(ctx, itemExplanation.body, x, y + 23, width) + 20
  }
  ctx.strokeStyle = BORDER
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + width, y)
  ctx.stroke()
  return y + 38
}

async function pngReport(
  items: ReportItem[],
  settings: AnalysisSettings,
  portrait: boolean
): Promise<Blob> {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = items.length * COLUMN_WIDTH + 40
  canvas.height = items.some((item) => item.result.region) ? 3800 : 2100
  const ctx = canvasContext(canvas)
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  text(
    ctx,
    m.report_color_analysis_report({ v0: String(SITE_NAME) }),
    32,
    48,
    26,
    INK,
    true
  )
  text(
    ctx,
    m.report_srgb_cie_lab_d65_palette_colors_local_anal({
      v0: portrait ? m.color_tool_portrait_mode() : m.general_analysis(),
      v1: String(settings.colors),
    }),
    32,
    78,
    13,
    MUTED
  )
  text(
    ctx,
    m.report_transparent_pixels_excluded_partial_alpha_(),
    32,
    101,
    12,
    MUTED
  )
  let bottom = 0
  items.forEach((item, index) => {
    const x = 32 + index * COLUMN_WIDTH
    let y = wrappedText(
      ctx,
      `${item.label} · ${item.source.name}`,
      x,
      145,
      COLUMN_WIDTH - 45,
      17,
      INK
    )
    y = wrappedText(
      ctx,
      m.report_original_analyzed({
        v0: String(item.source.originalWidth),
        v1: String(item.source.originalHeight),
        v2: String(item.source.width),
        v3: String(item.source.height),
      }),
      x,
      y + 5,
      COLUMN_WIDTH - 45,
      12
    )
    y = drawScope(ctx, item, 'full', settings, portrait, x, y + 26)
    y = drawScope(ctx, item, 'region', settings, portrait, x, y + 10)
    bottom = Math.max(bottom, y)
  })
  const result = document.createElement('canvas')
  result.width = canvas.width
  result.height = Math.min(canvas.height, Math.ceil(bottom + 55))
  const output = canvasContext(result)
  output.drawImage(canvas, 0, 0)
  text(
    output,
    m.report_tools_color_approximate_palette_clusters_e({
      v0: String(SITE_NAME),
    }),
    32,
    result.height - 25,
    12,
    MUTED
  )
  return canvasBlob(result)
}

export async function downloadReport(
  format: 'png' | 'json',
  items: ReportItem[],
  settings: AnalysisSettings,
  portrait: boolean
) {
  const blob =
    format === 'png'
      ? await pngReport(items, settings, portrait)
      : new Blob(
          [
            JSON.stringify(
              createReportData(items, settings, portrait),
              null,
              2
            ),
          ],
          {
            type: 'application/json;charset=utf-8',
          }
        )
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${SITE_NAME.toLowerCase()}-color-${Date.now()}.${format}`
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
