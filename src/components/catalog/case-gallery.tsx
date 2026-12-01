import { ExpandIcon } from 'lucide-react'
import type { MasonryProps } from 'react-responsive-masonry'
import { Masonry, ResponsiveMasonry } from 'react-responsive-masonry'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { CaseView } from '@/lib/catalog/view'
import { CopyButton } from './copy-button'
import { ItemImage } from './item-image'

const CASE_COLUMNS = { 0: 2, 576: 3, 960: 4 }
const THUMB_WIDTHS = [160, 240, 320, 480, 640, 960, 1280]

interface CasePreviewProps {
  entry: CaseView
  label: string
}

// ResponsiveMasonry 注入列数；用网格保留空列，避免单张案例被拉到整页宽。
function CaseColumns({
  children,
  columnsCount = 2,
}: Pick<MasonryProps, 'children' | 'columnsCount'>) {
  return (
    <Masonry
      columnsCount={columnsCount}
      gutter='0.75rem'
      itemStyle={{ width: 'auto' }}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columnsCount}, minmax(0, 1fr))`,
      }}
    >
      {children}
    </Masonry>
  )
}

function CasePreview({ entry, label }: CasePreviewProps) {
  return (
    <DialogContent className='max-h-[92svh] overflow-y-auto overscroll-contain sm:max-w-4xl'>
      <DialogTitle className='pr-8'>{label}</DialogTitle>
      <img
        alt={label}
        className='mx-auto h-auto max-h-[72svh] w-auto max-w-full rounded-xl object-contain'
        height={960}
        src={entry.imageSrc}
        width={768}
      />
      {entry.prompt ? (
        <div className='grid min-w-0 gap-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h3 className='font-semibold'>完整提示词</h3>
            <CopyButton label='复制完整提示词' size='sm' text={entry.prompt} />
          </div>
          <p className='leading-relaxed break-words whitespace-pre-wrap'>
            {entry.prompt}
          </p>
        </div>
      ) : null}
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
    <ResponsiveMasonry columnsCountBreakPoints={CASE_COLUMNS}>
      <CaseColumns>
        {cases.map((entry, index) => {
          const label = `${name} · 成图 ${index + 1}`
          return (
            <DialogTrigger
              aria-label={`查看大图：${label}`}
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
              <span
                aria-hidden='true'
                className='bg-background/90 absolute right-2 bottom-2 rounded-full p-1.5'
              >
                <ExpandIcon className='size-4' />
              </span>
            </DialogTrigger>
          )
        })}
      </CaseColumns>
    </ResponsiveMasonry>
  )

  return (
    <section aria-label='成图案例' className='grid gap-4 border-t pt-6'>
      <header className='flex items-baseline gap-3'>
        <h2 className='text-xl font-semibold'>成图案例</h2>
        <span className='text-muted-foreground text-sm tabular-nums'>
          {cases.length} 张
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
