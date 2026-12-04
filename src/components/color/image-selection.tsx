import type { KeyboardEvent, PointerEvent } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { clamp } from '@/lib/color/color-space'
import { canvasContext, grayscaleCanvas } from '@/lib/color/image'
import type { Region, SourceImage } from '@/lib/color/types'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

interface Point {
  x: number
  y: number
}

function selection(first: Point, second: Point): Region {
  return {
    x: Math.min(first.x, second.x),
    y: Math.min(first.y, second.y),
    width: Math.abs(first.x - second.x),
    height: Math.abs(first.y - second.y),
  }
}

function pointerPoint(event: PointerEvent<HTMLButtonElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect()
  return {
    x: clamp((event.clientX - rect.left) / rect.width),
    y: clamp((event.clientY - rect.top) / rect.height),
  }
}

function GrayImage({ source }: { source: SourceImage }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const target = ref.current
    if (!target) {
      return
    }
    const gray = grayscaleCanvas(source)
    target.width = gray.width
    target.height = gray.height
    canvasContext(target).drawImage(gray, 0, 0)
  }, [source])
  return (
    <canvas
      aria-label={m.image_selection_perceptual_grayscale_of({
        v0: String(source.name),
      })}
      className='pointer-events-none block h-auto w-full'
      ref={ref}
      role='img'
    />
  )
}

export function ImageSelection({
  source,
  region,
  onSelect,
  viewMode = 'original',
  maxHeight = 540,
}: {
  source: SourceImage
  region: Region | null
  onSelect: (region: Region | null) => void
  viewMode?: 'original' | 'gray'
  maxHeight?: number
}) {
  const start = useRef<Point | null>(null)
  const [draft, setDraft] = useState<Region | null>(null)
  const visible = draft ?? region

  const handleKey = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onSelect(null)
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onSelect(region ?? { x: 0.25, y: 0.25, width: 0.5, height: 0.5 })
        return
      }
      if (!(region && event.key.startsWith('Arrow'))) {
        return
      }
      event.preventDefault()
      const dx =
        Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
      const dy =
        Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
      onSelect(
        event.shiftKey
          ? {
              ...region,
              width: clamp(region.width + dx * 0.02, 0.02, 1 - region.x),
              height: clamp(region.height + dy * 0.02, 0.02, 1 - region.y),
            }
          : {
              ...region,
              x: clamp(region.x + dx * 0.02, 0, 1 - region.width),
              y: clamp(region.y + dy * 0.02, 0, 1 - region.height),
            }
      )
    },
    [region, onSelect]
  )

  const finishSelection = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      if (!start.current) {
        return
      }
      const next = selection(start.current, pointerPoint(event))
      if (next.width * source.width >= 1 && next.height * source.height >= 1) {
        onSelect(next)
      }
      start.current = null
      setDraft(null)
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    },
    [source.width, source.height, onSelect]
  )

  const cancelSelection = useCallback(() => {
    start.current = null
    setDraft(null)
  }, [])
  const startSelection = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      if (!event.isPrimary || event.button !== 0) {
        return
      }
      event.currentTarget.focus()
      event.currentTarget.setPointerCapture(event.pointerId)
      start.current = pointerPoint(event)
      setDraft(null)
    },
    []
  )
  const moveSelection = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      if (start.current) {
        setDraft(selection(start.current, pointerPoint(event)))
      }
    },
    []
  )

  return (
    <div className='bg-muted/45 flex w-full justify-center overflow-hidden rounded-xl p-2'>
      <button
        aria-label={m.image_selection_select_a_region_on_enter_selects_the_cente(
          { v0: String(source.name) }
        )}
        className={cn(
          'ring-foreground/8 relative block max-w-full cursor-crosshair touch-none overflow-hidden rounded-lg shadow-sm ring-1 select-none focus-visible:outline-2 focus-visible:outline-offset-4'
        )}
        onKeyDown={handleKey}
        onPointerCancel={cancelSelection}
        onPointerDown={startSelection}
        onPointerMove={moveSelection}
        onPointerUp={finishSelection}
        style={{
          width: Math.min(
            source.width,
            (maxHeight * source.width) / source.height
          ),
        }}
        type='button'
      >
        {viewMode === 'gray' ? (
          <GrayImage source={source} />
        ) : (
          <img
            alt={source.name}
            className='pointer-events-none block h-auto w-full'
            draggable={false}
            height={source.height}
            src={source.url}
            width={source.width}
          />
        )}
        {!!visible && (
          <>
            <span
              aria-hidden
              className='pointer-events-none absolute bg-black/25'
              style={{
                inset: 0,
                clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${visible.x * 100}% ${visible.y * 100}%, ${visible.x * 100}% ${(visible.y + visible.height) * 100}%, ${(visible.x + visible.width) * 100}% ${(visible.y + visible.height) * 100}%, ${(visible.x + visible.width) * 100}% ${visible.y * 100}%, ${visible.x * 100}% ${visible.y * 100}%)`,
              }}
            />
            <span
              aria-hidden
              className='pointer-events-none absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.65),inset_0_0_0_1px_rgba(0,0,0,0.45)]'
              style={{
                left: `${visible.x * 100}%`,
                top: `${visible.y * 100}%`,
                width: `${visible.width * 100}%`,
                height: `${visible.height * 100}%`,
              }}
            />
          </>
        )}
      </button>
    </div>
  )
}
