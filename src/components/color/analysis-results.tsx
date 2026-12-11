import type { AnalysisSettings } from '@/lib/color/types'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import {
  ColorSection,
  LightnessSection,
  MetricsStrip,
  NotesSection,
  TransparentNotice,
} from './analysis-view'
import type { AnalysisScope } from './image-workspace'
import type { ColorImageState } from './use-color-image'

interface AnalysisInput {
  image: Pick<ColorImageState, 'busy' | 'region' | 'result' | 'source'>
  scope: AnalysisScope
}

const SECTIONS = [
  { key: 'metrics', title: m.color_tool_compare_metrics },
  { key: 'colors', title: m.color_tool_compare_colors },
  { key: 'tones', title: m.color_tool_compare_tones },
  { key: 'notes', title: m.color_tool_compare_observations },
] as const

function BusyBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'bg-muted/55 flex min-h-28 animate-pulse items-center justify-center rounded-2xl',
        className
      )}
      role='status'
    >
      <span className='sr-only'>{m.color_tool_updating_analysis()}</span>
    </div>
  )
}

// 每张图只确定一次分析范围和加载状态。单图按列展示，双图按同一指标对齐。
function analysisPanels(
  { image, scope }: AnalysisInput,
  settings: AnalysisSettings,
  portrait: boolean,
  compact: boolean
) {
  if (!image.source) {
    const empty = (
      <div className='bg-muted/40 ring-foreground/6 text-muted-foreground flex min-h-28 items-center justify-center rounded-2xl px-4 text-center text-sm ring-1'>
        {m.color_tool_import_an_image_to_see_its_analysis()}
      </div>
    )
    return { metrics: empty, colors: empty, tones: empty, notes: empty }
  }
  const region = scope === 'region' ? image.region : null
  const analysis = region ? image.result?.region : image.result?.full
  if (image.busy || !analysis) {
    return {
      metrics: <BusyBlock />,
      colors: <BusyBlock className='min-h-96' />,
      tones: <BusyBlock className='min-h-64' />,
      notes: <BusyBlock className='min-h-52' />,
    }
  }
  if (!(compact || analysis.effectivePixels)) {
    return {
      metrics: <TransparentNotice />,
      colors: null,
      tones: null,
      notes: null,
    }
  }
  return {
    metrics: analysis.effectivePixels ? (
      <MetricsStrip analysis={analysis} settings={settings} />
    ) : (
      <TransparentNotice />
    ),
    colors: (
      <ColorSection analysis={analysis} compact={compact} settings={settings} />
    ),
    tones: (
      <LightnessSection
        analysis={analysis}
        compact={compact}
        region={region}
        source={image.source}
      />
    ),
    notes: (
      <NotesSection
        analysis={analysis}
        compact={compact}
        portrait={portrait}
        selected={Boolean(region)}
        settings={settings}
      />
    ),
  }
}

export function AnalysisResults({
  first,
  second,
  portrait,
  settings,
}: {
  first: AnalysisInput
  second?: AnalysisInput
  portrait: boolean
  settings: AnalysisSettings
}) {
  const a = analysisPanels(first, settings, portrait, Boolean(second))
  if (!second) {
    return (
      <>
        {a.metrics}
        {a.colors}
        {a.tones}
        {a.notes}
      </>
    )
  }
  const b = analysisPanels(second, settings, portrait, true)
  const columns = { A: a, B: b }
  return SECTIONS.map(({ key, title }) => (
    <section
      aria-label={title()}
      className='grid items-stretch gap-4 lg:grid-cols-2'
      key={key}
    >
      {Object.entries(columns).map(([label, panels]) => (
        <div className='min-w-0 space-y-2' key={label}>
          <p className='text-muted-foreground flex items-center gap-1.5 text-xs font-medium'>
            <span className='bg-muted text-foreground grid size-5 place-items-center rounded-full text-[10px]'>
              {label}
            </span>
            {title()}
          </p>
          {panels[key]}
        </div>
      ))}
    </section>
  ))
}
