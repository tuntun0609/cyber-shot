import {
  ChevronUpIcon,
  ExpandIcon,
  TextAlignStartIcon,
  XIcon,
} from 'lucide-react'
import { Masonry, ResponsiveMasonry } from 'react-responsive-masonry'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { CaseView } from '@/lib/catalog/view'
import * as m from '@/paraglide/messages'
import { CopyButton } from './copy-button'
import { ItemImage } from './item-image'

// 与网格的容器查询一致：CSS 从首帧确定列宽，JS 测量后只负责分配图片。
const CASE_COLUMNS = { 0: 2, 576: 3, 960: 4 }
const THUMB_WIDTHS = [160, 240, 320, 480, 640, 960, 1280]

interface CasePreviewProps {
  entry: CaseView
  label: string
}

function CasePromptBar({ prompt }: { prompt: string }) {
  return (
    <footer className='flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-6'>
      <Popover>
        <PopoverTrigger render={<Button size='lg' variant='secondary' />}>
          <TextAlignStartIcon aria-hidden='true' className='hidden sm:block' />
          {m.case_gallery_prompt()}
          <ChevronUpIcon
            aria-hidden='true'
            className='size-3.5 transition-transform group-aria-expanded/button:rotate-180'
          />
        </PopoverTrigger>
        <PopoverContent
          align='start'
          aria-label={m.case_gallery_full_prompt()}
          className='max-h-[min(24rem,50svh,var(--available-height))] w-[min(24rem,calc(100vw-3rem))] max-w-(--available-width) space-y-2 overflow-y-auto overscroll-contain'
          side='top'
          sideOffset={10}
        >
          <h3 className='text-sm font-semibold'>
            {m.case_gallery_full_prompt()}
          </h3>
          <p className='leading-relaxed wrap-anywhere whitespace-pre-wrap select-text'>
            {prompt}
          </p>
        </PopoverContent>
      </Popover>
      <CopyButton
        label={m.case_gallery_copy_full_prompt()}
        promptSource='case_gallery'
        size='lg'
        text={prompt}
        variant='default'
      />
    </footer>
  )
}

function CasePreview({ entry, label }: CasePreviewProps) {
  return (
    <DialogContent
      className='bg-background text-foreground flex h-[min(90svh,52rem)] w-[min(60rem,94vw)] flex-col gap-0 overflow-hidden p-0 sm:max-w-none'
      showCloseButton={false}
    >
      <header className='flex shrink-0 items-start justify-between gap-4 px-4 pt-4 sm:px-6 sm:pt-5'>
        <div className='min-w-0 space-y-1'>
          <p
            aria-hidden='true'
            className='text-muted-foreground text-[10px] font-semibold tracking-[0.16em]'
          >
            LIGHTBOX
          </p>
          <DialogTitle className='line-clamp-2 leading-snug font-semibold sm:text-lg'>
            {label}
          </DialogTitle>
        </div>
        <DialogClose
          aria-label={m.case_gallery_close_image_preview()}
          render={<Button size='icon' variant='secondary' />}
        >
          <XIcon aria-hidden='true' />
        </DialogClose>
      </header>
      <div className='min-h-0 flex-1 px-4 py-3 sm:px-6 sm:py-4'>
        <img
          alt={label}
          className='block size-full object-contain'
          height={960}
          src={entry.imageSrc}
          width={768}
        />
      </div>
      {entry.prompt?.trim() ? <CasePromptBar prompt={entry.prompt} /> : null}
    </DialogContent>
  )
}

export function CaseGallery({
  cases,
  name,
}: {
  cases: CaseView[]
  name: string
}) {
  if (!cases.length) {
    return null
  }

  const thumbnails = (
    <ResponsiveMasonry
      className='@container'
      columnsCountBreakPoints={CASE_COLUMNS}
    >
      <Masonry
        className='grid-cols-2 [@container_(width>576px)]:grid-cols-3 [@container_(width>960px)]:grid-cols-4'
        gutter='0.75rem'
        itemStyle={{ width: 'auto' }}
        style={{ display: 'grid' }}
      >
        {cases.map((entry, index) => {
          const label = `${name} · ${entry.isFeatured ? m.case_gallery_featured_result() : m.case_gallery_result()} ${index + 1}`
          return (
            <DialogTrigger
              aria-label={m.case_gallery_enlarge({ v0: String(label) })}
              className='bg-muted ring-foreground/8 relative block w-full min-w-0 cursor-zoom-in overflow-hidden rounded-2xl ring-1'
              id={`case-preview-${entry.id}`}
              key={entry.id}
              payload={{ entry, label }}
            >
              <ItemImage
                alt={label}
                breakpoints={THUMB_WIDTHS}
                sizes='(min-width: 1024px) 17rem, (min-width: 640px) 33vw, 50vw'
                src={entry.imageSrc}
              />
              {entry.isFeatured ? (
                <Badge aria-hidden='true' className='absolute top-2 left-2'>
                  {m.case_gallery_featured()}
                </Badge>
              ) : null}
              <span
                aria-hidden='true'
                className='bg-background/90 absolute right-2 bottom-2 rounded-full p-1.5'
              >
                <ExpandIcon className='size-4' />
              </span>
            </DialogTrigger>
          )
        })}
      </Masonry>
    </ResponsiveMasonry>
  )

  return (
    <section
      aria-label={m.case_gallery_gallery()}
      className='grid gap-4 border-t pt-6'
    >
      <header className='flex items-baseline gap-3'>
        <h2 className='text-xl font-semibold'>{m.case_gallery_gallery()}</h2>
        <span className='text-muted-foreground text-sm tabular-nums'>
          {cases.length} {m.case_gallery_images()}
        </span>
      </header>
      <Dialog<CasePreviewProps>>
        {({ payload }) => (
          <>
            {thumbnails}
            {payload ? <CasePreview {...payload} /> : null}
          </>
        )}
      </Dialog>
    </section>
  )
}
