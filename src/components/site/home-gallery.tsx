import {
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from 'lucide-react'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import { useCallback, useRef, useState } from 'react'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import type { HomePortrait } from '@/lib/catalog/home'
import { itemName } from '@/lib/catalog/translations'
import type { BrowseItemView } from '@/lib/catalog/view'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

interface Gesture {
  dragging: boolean
  id: number
  start: number
  step: number
  x: number
  y: number
}

// 用连续序号作为 key，首尾交接时只替换两端的卡片。
function visiblePositions(center: number, count: number) {
  const positions: number[] = []
  for (let offset = -4; offset <= 4; offset += 1) {
    const index = center + offset
    if (count >= 7 || (index >= 0 && index < count)) {
      positions.push(index)
    }
  }
  return positions
}

export function HomeGallery({
  gallery,
  onPreview,
}: {
  gallery: HomePortrait[]
  onPreview: (item: BrowseItemView) => void
}) {
  const count = gallery.length
  const [position, setPosition] = useState(0)
  const [dragging, setDragging] = useState(false)
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef<boolean>(false)
  const center = Math.round(position)
  const wrap = useCallback(
    (index: number) => ((index % count) + count) % count,
    [count]
  )
  const clamp = useCallback(
    (value: number) =>
      count >= 7 ? value : Math.min(count - 1, Math.max(0, value)),
    [count]
  )

  const start = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!event.isPrimary || event.button !== 0 || count < 2) {
        return
      }
      suppressClick.current = false
      const card = event.currentTarget.querySelector('button')
      if (card) {
        gesture.current = {
          dragging: false,
          id: event.pointerId,
          start: position,
          step: card.offsetWidth * 1.08,
          x: event.clientX,
          y: event.clientY,
        }
      }
    },
    [count, position]
  )

  const move = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const g = gesture.current
      if (!g || g.id !== event.pointerId) {
        return
      }
      const dx = event.clientX - g.x
      if (!g.dragging) {
        if (Math.abs(dx) < 7) {
          return
        }
        if (Math.abs(event.clientY - g.y) > Math.abs(dx)) {
          gesture.current = null
          return
        }
        event.currentTarget.setPointerCapture(g.id)
        suppressClick.current = true
        g.dragging = true
        setDragging(true)
      }
      setPosition(clamp(g.start - dx / g.step))
    },
    [clamp]
  )

  const finish = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const g = gesture.current
      if (!g || g.id !== event.pointerId) {
        return
      }
      gesture.current = null
      if (g.dragging) {
        const delta = position - g.start
        const steps =
          Math.abs(delta) > 0.22 && Math.abs(delta) < 0.5
            ? Math.sign(delta)
            : Math.round(delta)
        setPosition(clamp(g.start + steps))
        setDragging(false)
      }
    },
    [clamp, position]
  )

  const leave = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!gesture.current?.dragging) {
        finish(event)
      }
    },
    [finish]
  )

  const release = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      // 触屏从卡片转移捕获到容器时，忽略卡片冒泡的 lostpointercapture。
      if (event.target === event.currentTarget) {
        finish(event)
      }
    },
    [finish]
  )

  const navigate = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
        return
      }
      event.preventDefault()
      const next = clamp(center + (event.key === 'ArrowRight' ? 1 : -1))
      const target =
        event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
          `[data-position="${next}"]`
        )
      target?.focus({ preventScroll: true })
      setPosition(next)
    },
    [center, clamp]
  )

  const open = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (!suppressClick.current || event.detail === 0) {
        const index = Number(event.currentTarget.dataset.position)
        onPreview(gallery[wrap(index)].item)
      }
    },
    [gallery, onPreview, wrap]
  )

  const advance = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const direction = Number(event.currentTarget.value)
      setPosition((value) => clamp(Math.round(value) + direction))
    },
    [clamp]
  )

  if (count === 0) {
    return null
  }
  const current = gallery[wrap(center)]
  return (
    <section
      aria-label={m.case_gallery_gallery()}
      className='relative isolate -mx-4 mt-12 sm:-mx-6 md:mx-0 md:mt-16 lg:mt-20'
    >
      <div
        className='before:from-background after:from-background relative h-[clamp(180px,51vw,306px)] touch-pan-y touch-pinch-zoom overflow-clip select-none before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-[8%] before:bg-linear-to-r before:to-transparent after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-10 after:w-[8%] after:bg-linear-to-l after:to-transparent md:h-[clamp(214px,26vw,260px)] lg:h-[clamp(227px,23vw,306px)]'
        onLostPointerCapture={release}
        onPointerCancel={finish}
        onPointerDown={start}
        onPointerLeave={leave}
        onPointerMove={move}
        onPointerUp={finish}
      >
        {visiblePositions(center, count).map((index) => {
          const { item, imageSrc } = gallery[wrap(index)]
          const slot = index - position
          const active = index === center
          const name = itemName(item)
          return (
            <button
              aria-current={active}
              aria-label={`${name} · ${wrap(index) + 1} / ${count}`}
              className={cn(
                'group bg-muted absolute top-[6%] left-1/2 aspect-4/5 w-[min(32%,188px)] cursor-grab overflow-hidden rounded-[13px] focus-visible:-outline-offset-4 active:cursor-grabbing md:w-[18%] lg:w-[16%] lg:rounded-[17px]',
                !dragging &&
                  'motion-safe:transition-transform motion-safe:duration-350 motion-safe:ease-out'
              )}
              data-position={index}
              key={index}
              onClick={open}
              onKeyDown={navigate}
              style={{
                transform: `translate(${slot * 108 - 50}%, ${slot * slot * 3.1}%) rotate(${slot * 4.1}deg)`,
              }}
              tabIndex={active ? 0 : -1}
              type='button'
            >
              <ItemImage
                alt=''
                aspectRatio={4 / 5}
                breakpoints={[240, 400, 640]}
                className='can-hover:group-hover:scale-105 pointer-events-none motion-safe:transition-transform motion-safe:duration-300'
                priority={active}
                sizes='(max-width: 767px) 32vw, (max-width: 1023px) 18vw, 185px'
                src={imageSrc}
              />
              <span
                className={cn(
                  'pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-linear-to-t from-black/75 to-transparent px-2 pt-7 pb-2 text-left text-xs text-white transition-opacity lg:px-3.5 lg:pt-9 lg:pb-3 lg:text-sm',
                  !active && 'can-hover:group-hover:opacity-100 opacity-0'
                )}
              >
                <span className='truncate'>{name}</span>
                <ArrowUpRightIcon aria-hidden className='size-4 shrink-0' />
              </span>
            </button>
          )
        })}
      </div>
      <span aria-live='polite' className='sr-only'>
        {dragging ? null : itemName(current.item)}
      </span>
      {count > 1 && (
        <div className='pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-2'>
          {[-1, 1].map((direction) => {
            const Icon = direction < 0 ? ChevronLeftIcon : ChevronRightIcon
            return (
              <Button
                aria-label={
                  direction < 0 ? m.home_page_previous() : m.home_page_next()
                }
                className='bg-background dark:bg-background hover:bg-muted pointer-events-auto size-8 shadow-sm md:size-10'
                disabled={clamp(center + direction) === center || dragging}
                key={direction}
                onClick={advance}
                size='icon'
                value={direction}
                variant='outline'
              >
                <Icon aria-hidden className='size-4 md:size-5' />
              </Button>
            )
          })}
        </div>
      )}
    </section>
  )
}
