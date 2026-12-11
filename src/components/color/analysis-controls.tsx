import { RotateCcwIcon, SlidersHorizontalIcon } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useId } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { AnalysisSettings } from '@/lib/color/types'
import { DEFAULT_SETTINGS } from '@/lib/color/types'
import * as m from '@/paraglide/messages'

function settingsChanged(settings: AnalysisSettings) {
  return (
    settings.colors !== DEFAULT_SETTINGS.colors ||
    settings.neutralChroma !== DEFAULT_SETTINGS.neutralChroma ||
    settings.highChroma !== DEFAULT_SETTINGS.highChroma
  )
}

function HelpContent() {
  return (
    <div className='space-y-5 text-sm leading-relaxed'>
      <section className='space-y-2'>
        <h3 className='font-medium'>{m.color_tool_method_and_limitations()}</h3>
        <p className='text-muted-foreground'>
          {m.color_tool_the_browser_converts_pixels_to_srgb_we_cal()}
        </p>
        <p className='text-muted-foreground'>
          {m.color_tool_transparent_pixels_are_excluded_partial_tr()}
        </p>
        <p className='text-muted-foreground'>
          {m.color_tool_images_stay_in_this_tab_and_must_be_import()}
        </p>
      </section>
      <section className='space-y-2'>
        <h3 className='font-medium'>
          {m.color_tool_region_keyboard_shortcuts()}
        </h3>
        <ul className='text-muted-foreground list-disc space-y-1 pl-5'>
          <li>{m.color_tool_enter_space_select_the_center()}</li>
          <li>{m.color_tool_arrow_keys_move_selection()}</li>
          <li>{m.color_tool_shift_arrows_resize_selection()}</li>
          <li>{m.color_tool_esc_clear_selection()}</li>
        </ul>
      </section>
    </div>
  )
}

export function HelpDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className='max-h-[85svh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{m.color_tool_method_and_shortcuts()}</DialogTitle>
          <DialogDescription>
            {m.color_tool_analysis_runs_locally_in_your_browser_resu()}
          </DialogDescription>
        </DialogHeader>
        <HelpContent />
      </DialogContent>
    </Dialog>
  )
}

export function SettingsPopover({
  settings,
  onChange,
}: {
  settings: AnalysisSettings
  onChange: (settings: AnalysisSettings) => void
}) {
  const prefix = useId()
  const changed = settingsChanged(settings)
  const handleSettingChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onChange({
        ...settings,
        [event.currentTarget.name]: Number(event.currentTarget.value),
      })
    },
    [settings, onChange]
  )
  const resetSettings = useCallback(
    () => onChange(DEFAULT_SETTINGS),
    [onChange]
  )
  const fields = [
    {
      key: 'colors',
      label: m.color_tool_palette_colors(),
      min: 3,
      max: 12,
      note: m.color_tool_similar_colors_merge_monochrome_images_may(),
    },
    {
      key: 'neutralChroma',
      label: m.color_tool_chromatic_threshold_c(),
      min: 4,
      max: 30,
      note: m.color_tool_pixels_below_this_value_count_as_low_chrom(),
    },
    {
      key: 'highChroma',
      label: m.color_tool_high_chroma_threshold_c(),
      min: 35,
      max: 100,
      note: m.color_tool_only_pixels_strictly_above_this_value_coun(),
    },
  ] as const
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={m.color_tool_analysis_settings()}
            size='sm'
            variant='outline'
          />
        }
      >
        <SlidersHorizontalIcon /> {m.color_tool_settings()}
        {!!changed && (
          <span aria-hidden className='bg-primary size-1.5 rounded-full' />
        )}
      </PopoverTrigger>
      <PopoverContent align='end' className='w-72 space-y-3'>
        <div className='flex items-center justify-between gap-2'>
          <h2 className='text-sm font-semibold'>
            {m.color_tool_analysis_settings()}
          </h2>
          <Button onClick={resetSettings} size='xs' variant='ghost'>
            <RotateCcwIcon /> {m.color_tool_reset_defaults()}
          </Button>
        </div>
        <fieldset
          aria-label={m.color_tool_shared_analysis_settings_for_both_images()}
          className='space-y-3'
        >
          {fields.map((field) => (
            <div className='min-w-0' key={field.key}>
              <label
                className='flex items-center justify-between gap-2 text-xs font-medium'
                htmlFor={`${prefix}-${field.key}`}
              >
                {field.label}{' '}
                <span className='tabular-nums'>{settings[field.key]}</span>
              </label>
              <input
                className='accent-primary mt-1 block h-6 w-full cursor-pointer'
                id={`${prefix}-${field.key}`}
                max={field.max}
                min={field.min}
                name={field.key}
                onChange={handleSettingChange}
                step={1}
                type='range'
                value={settings[field.key]}
              />
              <p className='text-muted-foreground text-xs'>{field.note}</p>
            </div>
          ))}
        </fieldset>
      </PopoverContent>
    </Popover>
  )
}
