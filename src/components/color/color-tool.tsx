import {
  ArrowDownToLineIcon,
  ChevronDownIcon,
  CircleHelpIcon,
  ImagePlusIcon,
  LoaderCircleIcon,
  UserRoundIcon,
} from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getActionTracker } from '@/lib/analytics'
import type { ReportItem } from '@/lib/color/report'
import { downloadReport } from '@/lib/color/report'
import { DEFAULT_SETTINGS } from '@/lib/color/types'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'
import { HelpDialog, SettingsPopover } from './analysis-controls'
import { AnalysisResults } from './analysis-results'
import type { AnalysisScope } from './image-workspace'
import { ImageCanvasPanel } from './image-workspace'
import { useColorImage } from './use-color-image'

function EmptyState({
  firstError,
  onFiles,
  onCompare,
}: {
  firstError: string | null
  onFiles: (files: File[]) => void
  onCompare: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dropRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const chooseFile = useCallback(() => inputRef.current?.click(), [])
  const openHelp = useCallback(() => setHelpOpen(true), [])
  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onFiles(Array.from(event.target.files ?? []))
      event.target.value = ''
    },
    [onFiles]
  )
  useEffect(() => {
    const element = dropRef.current
    if (!element) {
      return
    }
    const over = (event: DragEvent) => {
      event.preventDefault()
      setDragging(true)
    }
    const leave = (event: DragEvent) => {
      if (
        !(
          event.relatedTarget instanceof Node &&
          element.contains(event.relatedTarget)
        )
      ) {
        setDragging(false)
      }
    }
    const drop = (event: DragEvent) => {
      event.preventDefault()
      setDragging(false)
      onFiles(Array.from(event.dataTransfer?.files ?? []))
    }
    element.addEventListener('dragover', over)
    element.addEventListener('dragleave', leave)
    element.addEventListener('drop', drop)
    return () => {
      element.removeEventListener('dragover', over)
      element.removeEventListener('dragleave', leave)
      element.removeEventListener('drop', drop)
    }
  }, [onFiles])

  return (
    <main className='mx-auto flex min-h-[calc(100svh-12rem)] max-w-3xl flex-col items-center justify-center px-4 py-10'>
      <div className='mb-8 text-center'>
        <h1 className='text-3xl font-semibold tracking-tight'>
          {m.color_tool_color_analysis()}
        </h1>
        <p className='text-muted-foreground mt-2'>
          {m.color_tool_explore_dominant_colors_cie_lab_hue_and_to()}
        </p>
      </div>
      <div
        className={cn(
          'bg-card ring-foreground/8 w-full rounded-3xl p-3 ring-1 transition-shadow',
          dragging && 'ring-foreground/40 ring-2'
        )}
        ref={dropRef}
      >
        <div className='flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed px-6 py-10 text-center'>
          <span className='bg-muted text-muted-foreground grid size-14 place-items-center rounded-2xl'>
            <ImagePlusIcon className='size-7' />
          </span>
          <div>
            <p className='font-medium'>
              {m.color_tool_drop_an_image_choose_a_file_or_paste()}
            </p>
            <p className='text-muted-foreground mt-1 text-sm'>
              {m.color_tool_drop_two_images_to_compare_them_side_by_si()}
            </p>
          </div>
          {!!firstError && (
            <p className='text-destructive text-sm' role='alert'>
              {firstError}
            </p>
          )}
          <div className='flex flex-wrap justify-center gap-2'>
            <Button onClick={chooseFile} size='lg'>
              <ImagePlusIcon /> {m.color_tool_choose_image()}
            </Button>
            <Button onClick={onCompare} size='lg' variant='outline'>
              {m.color_tool_compare_two_images()}
            </Button>
          </div>
        </div>
      </div>
      <input
        accept='image/jpeg,image/png,image/webp'
        aria-label={m.color_tool_choose_image()}
        className='sr-only'
        multiple
        onChange={handleFileChange}
        ref={inputRef}
        tabIndex={-1}
        type='file'
      />
      <p className='text-muted-foreground mt-5 text-center text-xs'>
        {m.color_tool_jpg_png_webp_20_mb_per_image_local_process()}{' '}
        <button
          className='hover:text-foreground underline underline-offset-3'
          onClick={openHelp}
          type='button'
        >
          {m.color_tool_method_and_shortcuts()}
        </button>
      </p>
      <HelpDialog onOpenChange={setHelpOpen} open={helpOpen} />
    </main>
  )
}

export function ColorTool() {
  useLocale()
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [compare, setCompare] = useState(false)
  const [portrait, setPortrait] = useState(false)
  const [pasteTarget, setPasteTarget] = useState<'a' | 'b'>('a')
  const [firstScope, setFirstScope] = useState<AnalysisScope>('full')
  const [secondScope, setSecondScope] = useState<AnalysisScope>('full')
  const [exporting, setExporting] = useState<'png' | 'json' | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const first = useColorImage(settings)
  const second = useColorImage(settings)
  const activateFirst = useCallback(() => setPasteTarget('a'), [])
  const activateSecond = useCallback(() => setPasteTarget('b'), [])
  const enableCompare = useCallback(() => setCompare(true), [])
  const openHelp = useCallback(() => setHelpOpen(true), [])
  const showSingle = useCallback(() => setCompare(false), [])
  const togglePortrait = useCallback(() => setPortrait((value) => !value), [])

  const loadInitialFiles = useCallback(
    (files: File[]) => {
      if (!files.length) {
        return
      }
      first.loadFile(files[0])
      if (files.length > 1) {
        second.loadFile(files[1])
        setCompare(true)
      }
      if (files.length > 2) {
        toast.info(m.color_tool_two_images_at_a_time_the_first_two_were_im())
      }
    },
    [first, second]
  )

  const loadPastedFile =
    compare && pasteTarget === 'b' ? second.loadFile : first.loadFile
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.items ?? [])
        .find((item) => item.kind === 'file' && item.type.startsWith('image/'))
        ?.getAsFile()
      if (file) {
        event.preventDefault()
        loadPastedFile(file)
      }
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [loadPastedFile])

  const visibleImages = compare ? [first, second] : [first]
  const ready =
    visibleImages.some((image) => image.result) &&
    visibleImages.every(
      (image) => !image.busy && (!image.source || image.result)
    )
  const exportResult = useCallback(
    async (format: 'png' | 'json') => {
      const images = compare ? [first, second] : [first]
      const items: ReportItem[] = []
      for (const [index, image] of images.entries()) {
        if (image.source && image.result) {
          items.push({
            label: index === 0 ? 'A' : 'B',
            source: image.source,
            region: image.region,
            result: image.result,
          })
        }
      }
      if (!items.length) {
        return
      }
      setExporting(format)
      const track = getActionTracker()
      try {
        await downloadReport(format, items, settings, portrait)
        track('export_color_report', { report_format: format })
        toast.success(
          m.color_tool_report_ready({ v0: String(format.toUpperCase()) })
        )
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : m.color_tool_export_failed_try_again()
        )
      } finally {
        setExporting(null)
      }
    },
    [compare, first, second, settings, portrait]
  )
  const exportPng = useCallback(() => exportResult('png'), [exportResult])
  const exportJson = useCallback(() => exportResult('json'), [exportResult])
  const empty = !(compare || first.source)
  const hasAnalysisImage = Boolean(first.source || second.source)

  return (
    <>
      <SiteHeader />
      {empty ? (
        <EmptyState
          firstError={first.error}
          onCompare={enableCompare}
          onFiles={loadInitialFiles}
        />
      ) : (
        <>
          <section
            aria-label={m.color_tool_analysis_toolbar()}
            className='bg-background/90 sticky top-(--site-header-height) z-20 border-b backdrop-blur-md'
          >
            <div className='mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='hidden text-sm font-semibold tracking-tight sm:inline'>
                  {m.color_tool_color_analysis()}
                </h1>
                <span
                  aria-hidden
                  className='bg-border hidden h-4 w-px sm:block'
                />
                <fieldset
                  aria-label={m.color_tool_analysis_layout()}
                  className='bg-muted flex gap-0.5 rounded-full p-0.5'
                >
                  <Button
                    aria-pressed={!compare}
                    className={
                      compare
                        ? 'text-muted-foreground hover:text-foreground'
                        : 'bg-background text-foreground ring-foreground/10 hover:bg-background dark:bg-accent dark:hover:bg-accent shadow-xs ring-1'
                    }
                    onClick={showSingle}
                    size='sm'
                    variant='ghost'
                  >
                    {m.color_tool_single()}
                  </Button>
                  <Button
                    aria-pressed={compare}
                    className={
                      compare
                        ? 'bg-background text-foreground ring-foreground/10 hover:bg-background dark:bg-accent dark:hover:bg-accent shadow-xs ring-1'
                        : 'text-muted-foreground hover:text-foreground'
                    }
                    onClick={enableCompare}
                    size='sm'
                    variant='ghost'
                  >
                    {m.color_tool_compare()}
                  </Button>
                </fieldset>
                <Button
                  aria-pressed={portrait}
                  className={cn(portrait && 'ring-foreground/15 ring-1')}
                  onClick={togglePortrait}
                  size='sm'
                  variant={portrait ? 'secondary' : 'ghost'}
                >
                  <UserRoundIcon /> {m.color_tool_portrait_mode()}
                </Button>
              </div>
              <div className='flex flex-wrap items-center gap-1.5'>
                <SettingsPopover onChange={setSettings} settings={settings} />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        disabled={!ready || Boolean(exporting)}
                        size='sm'
                        variant='outline'
                      />
                    }
                  >
                    {exporting ? (
                      <LoaderCircleIcon className='animate-spin' />
                    ) : (
                      <ArrowDownToLineIcon />
                    )}
                    {m.color_tool_export()}
                    <ChevronDownIcon className='text-muted-foreground' />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' className='w-44'>
                    <DropdownMenuItem onClick={exportPng}>
                      {m.color_tool_png_report()}
                      <span className='text-muted-foreground ml-auto text-xs'>
                        {m.color_tool_long_image()}
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={exportJson}>
                      {m.color_tool_json_data()}
                      <span className='text-muted-foreground ml-auto text-xs'>
                        {m.color_tool_values()}
                      </span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  aria-label={m.color_tool_method_and_shortcuts()}
                  onClick={openHelp}
                  size='icon-sm'
                  variant='ghost'
                >
                  <CircleHelpIcon />
                </Button>
              </div>
            </div>
          </section>
          <HelpDialog onOpenChange={setHelpOpen} open={helpOpen} />
          {compare ? (
            <main className='mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6'>
              <section
                aria-label={m.color_tool_compare_images()}
                className='grid items-stretch gap-4 lg:grid-cols-2'
              >
                <ImageCanvasPanel
                  active={pasteTarget === 'a'}
                  compare
                  image={first}
                  label='A'
                  maxHeight={360}
                  onActivate={activateFirst}
                  onScopeChange={setFirstScope}
                  portrait={portrait}
                  scope={firstScope}
                />
                <ImageCanvasPanel
                  active={pasteTarget === 'b'}
                  compare
                  image={second}
                  label='B'
                  maxHeight={360}
                  onActivate={activateSecond}
                  onScopeChange={setSecondScope}
                  portrait={portrait}
                  scope={secondScope}
                />
              </section>
              {!!hasAnalysisImage && (
                <AnalysisResults
                  first={{ image: first, scope: firstScope }}
                  portrait={portrait}
                  second={{ image: second, scope: secondScope }}
                  settings={settings}
                />
              )}
            </main>
          ) : (
            <main className='mx-auto max-w-[1600px] px-4 py-5 sm:px-6'>
              <div className='grid items-start gap-6 lg:grid-cols-[minmax(360px,44%)_minmax(0,1fr)] xl:grid-cols-[minmax(420px,45%)_minmax(0,1fr)]'>
                <div className='lg:sticky lg:top-[calc(var(--site-header-height)+3.75rem)]'>
                  <ImageCanvasPanel
                    active
                    compare={false}
                    image={first}
                    label='A'
                    maxHeight={540}
                    onActivate={activateFirst}
                    onScopeChange={setFirstScope}
                    portrait={portrait}
                    scope={firstScope}
                  />
                </div>
                <div className='min-w-0 space-y-5'>
                  <AnalysisResults
                    first={{ image: first, scope: firstScope }}
                    portrait={portrait}
                    settings={settings}
                  />
                </div>
              </div>
            </main>
          )}
        </>
      )}
      <SiteFooter />
    </>
  )
}
