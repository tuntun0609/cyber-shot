import { useCallback, useEffect, useId, useRef } from 'react'
import { useCopy } from '@/components/catalog/copy-button'
import { canvasContext, previewCanvas } from '@/lib/color/image'
import {
  percent,
  WHEEL_CENTER,
  WHEEL_COLORS,
  WHEEL_MAX_CHROMA,
  WHEEL_RADIUS,
  WHEEL_RINGS,
  wheelPoint,
} from '@/lib/color/presentation'
import type {
  ColorAnalysis,
  PaletteColor,
  Region,
  SourceImage,
} from '@/lib/color/types'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

function WheelPointButton({
  color,
  onHoverHex,
}: {
  color: PaletteColor
  onHoverHex?: (hex: string | null) => void
}) {
  const { copy } = useCopy()
  const point = wheelPoint(color)
  const copyColor = useCallback(() => copy(color.hex), [copy, color.hex])
  const activateHover = useCallback(
    () => onHoverHex?.(color.hex),
    [onHoverHex, color.hex]
  )
  const clearHover = useCallback(() => onHoverHex?.(null), [onHoverHex])
  return (
    <button
      aria-label={m.analysis_view_copy_share({
        v0: String(color.hex),
        v1: String(percent(color.percentage)),
      })}
      className='focus-visible:ring-foreground absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:ring-2 focus-visible:outline-none'
      onBlur={clearHover}
      onClick={copyColor}
      onFocus={activateHover}
      onMouseEnter={activateHover}
      onMouseLeave={clearHover}
      style={{
        left: `${(point.x / 320) * 100}%`,
        top: `${(point.y / 320) * 100}%`,
        width: `${(((point.radius + 7) * 2) / 320) * 100}%`,
        minWidth: 24,
      }}
      type='button'
    />
  )
}

export function ChromaWheel({
  colors,
  activeHex,
  onHoverHex,
}: {
  colors: PaletteColor[]
  activeHex?: string | null
  onHoverHex?: (hex: string | null) => void
}) {
  const titleId = useId()
  const active = colors.find((color) => color.hex === activeHex)
  return (
    <figure className='min-w-0'>
      <figcaption className='mb-2 text-sm font-medium'>
        {m.charts_lab_hue_and_chroma()}
      </figcaption>
      <div className='relative mx-auto w-full max-w-64'>
        <svg
          aria-labelledby={titleId}
          className='block w-full'
          role='img'
          viewBox='0 0 320 320'
        >
          <title id={titleId}>
            {m.charts_hue_wheel_angle_shows_hue_radius_shows_chr()}
          </title>
          {WHEEL_RINGS.map((value) => (
            <g key={value}>
              <circle
                className='stroke-border'
                cx={WHEEL_CENTER}
                cy={WHEEL_CENTER}
                fill='none'
                r={(value / WHEEL_MAX_CHROMA) * WHEEL_RADIUS}
              />
              <text
                className='fill-muted-foreground text-[11px]'
                x={
                  WHEEL_CENTER + (value / WHEEL_MAX_CHROMA) * WHEEL_RADIUS - 13
                }
                y={WHEEL_CENTER - 5}
              >
                {value}
              </text>
            </g>
          ))}
          {WHEEL_COLORS.map((color, i) => {
            const angle = (i * Math.PI) / 60
            const end = ((i + 1) * Math.PI) / 60
            return (
              <path
                d={`M ${160 + 134 * Math.cos(angle)} ${160 - 134 * Math.sin(angle)} A 134 134 0 0 0 ${160 + 134 * Math.cos(end)} ${160 - 134 * Math.sin(end)}`}
                fill='none'
                key={color + String(i)}
                stroke={color}
                strokeWidth={5}
              />
            )
          })}
          <g className='fill-muted-foreground text-[10px]' textAnchor='middle'>
            <text x={160} y={14}>
              {m.charts_b_yellow()}
            </text>
            <text x={160} y={315}>
              {m.charts_b_blue()}
            </text>
            <text x={17} y={309}>
              {m.charts_a_green()}
            </text>
            <text x={299} y={309}>
              {m.charts_a_red()}
            </text>
            <text x={160} y={189}>
              {m.charts_low_chroma()}
            </text>
          </g>
          {colors.map((color) => {
            const point = wheelPoint(color)
            const highlighted = color.hex === activeHex
            return (
              <g key={color.hex}>
                <circle
                  className={cn(
                    'stroke-background transition-opacity',
                    activeHex && !highlighted && 'opacity-30'
                  )}
                  cx={point.x}
                  cy={point.y}
                  fill={color.hex}
                  r={highlighted ? point.radius + 3 : point.radius}
                  strokeWidth={1.5}
                >
                  <title>
                    {`${color.hex} · ${percent(color.percentage)} · C* ${color.chroma.toFixed(1)} · h° ${color.hue.toFixed(1)}`}
                  </title>
                </circle>
                {!!highlighted && (
                  <circle
                    className='stroke-foreground pointer-events-none'
                    cx={point.x}
                    cy={point.y}
                    fill='none'
                    r={point.radius + 6}
                    strokeWidth={1.5}
                  />
                )}
              </g>
            )
          })}
        </svg>
        {colors.map((color) => (
          <WheelPointButton
            color={color}
            key={color.hex}
            onHoverHex={onHoverHex}
          />
        ))}
      </div>
      <p
        aria-live='polite'
        className='text-muted-foreground mt-2 min-h-8 text-xs leading-relaxed'
      >
        {active
          ? m.charts_share_chroma_c_hue_h({
              v0: String(active.hex),
              v1: String(percent(active.percentage)),
              v2: String(active.chroma.toFixed(1)),
              v3: String(active.hue.toFixed(1)),
            })
          : m.charts_angle_hue_radius_chroma_0_140_dot_area_pix()}
      </p>
    </figure>
  )
}

export function LightnessChart({ analysis }: { analysis: ColorAnalysis }) {
  const titleId = useId()
  const { lightness } = analysis
  const max = Math.max(1, ...lightness.histogram)
  const bins = lightness.histogram.map((value, index) => ({
    value,
    lower: index * 10,
  }))
  return (
    <figure className='space-y-3'>
      <figcaption className='text-sm font-medium'>
        {m.charts_lightness_distribution()}
      </figcaption>
      <svg
        aria-labelledby={titleId}
        className='w-full'
        role='img'
        viewBox='0 0 320 150'
      >
        <title id={titleId}>
          {m.charts_l_histogram_mean_shadows_midtones_highligh({
            v0: String(lightness.mean.toFixed(1)),
            v1: String(percent(lightness.darkPercentage)),
            v2: String(percent(lightness.midPercentage)),
            v3: String(percent(lightness.lightPercentage)),
          })}
        </title>
        {bins.map(({ value, lower }) => (
          <rect
            className='fill-chart-3'
            height={(value / max) * 100}
            key={lower}
            rx={3}
            width={23}
            x={10 + lower * 3}
            y={115 - (value / max) * 100}
          >
            <title>{`L* ${lower}–${lower + 10}：${percent(value)}`}</title>
          </rect>
        ))}
        <path className='stroke-border' d='M 8 116 H 312' />
        <g className='fill-muted-foreground text-[10px]'>
          <text x={10} y={137}>
            {m.charts_0_dark()}
          </text>
          <text textAnchor='middle' x={160} y={137}>
            50
          </text>
          <text textAnchor='end' x={310} y={137}>
            {m.charts_light_100()}
          </text>
        </g>
      </svg>
      <dl className='grid grid-cols-3 gap-2 text-center text-xs'>
        {[
          [m.charts_shadows(), lightness.darkPercentage],
          [m.charts_midtones(), lightness.midPercentage],
          [m.charts_highlights(), lightness.lightPercentage],
        ].map(([label, value]) => (
          <div className='bg-muted rounded-xl p-2' key={label}>
            <dt className='text-muted-foreground'>{label}</dt>
            <dd className='mt-1 text-sm font-medium tabular-nums'>
              {percent(Number(value))}
            </dd>
          </div>
        ))}
      </dl>
      <p className='text-muted-foreground text-xs leading-relaxed'>
        {m.charts_l_bands_0_33_33_66_and_66_100_the_middle_9()} {lightness.p05}–
        {lightness.p95}
        {m.charts_the_histogram_shows_counts_not_positions()}
      </p>
    </figure>
  )
}

export function GrayPreview({
  source,
  region,
}: {
  source: SourceImage
  region: Region | null
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const target = ref.current
    if (!target) {
      return
    }
    const preview = previewCanvas(source, region, 'gray', 400)
    target.width = preview.width
    target.height = preview.height
    canvasContext(target).drawImage(preview, 0, 0)
  }, [source, region])
  return (
    <figure className='min-w-0 space-y-2'>
      <div className='bg-muted overflow-hidden rounded-xl p-1.5'>
        <canvas
          aria-label={m.charts_perceptual_grayscale({
            v0: String(region ? '框选区域' : '全图'),
          })}
          className='mx-auto block max-h-64 w-full object-contain'
          ref={ref}
          role='img'
        />
      </div>
      <figcaption className='text-muted-foreground text-center text-xs'>
        {m.charts_perceptual_grayscale_transparent_pixels_ex()}
      </figcaption>
    </figure>
  )
}
