import { ExpandIcon } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { CaseView } from '@/lib/catalog/view'
import { CopyButton } from './copy-button'
import { ItemImage } from './item-image'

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
  return (
    <section aria-label='成图案例' className='grid gap-4 border-t pt-6'>
      <header className='flex items-baseline gap-3'>
        <h2 className='text-xl font-semibold'>成图案例</h2>
        <span className='text-muted-foreground text-sm tabular-nums'>
          {cases.length} 张
        </span>
      </header>
      <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
        {cases.map((entry, index) => {
          const label = `${name} · 成图 ${index + 1}`
          return (
            <li key={entry.id}>
              <Dialog>
                <DialogTrigger
                  aria-label={`查看大图：${label}`}
                  className='group bg-muted ring-foreground/8 relative block aspect-4/5 w-full cursor-zoom-in overflow-hidden rounded-2xl ring-1'
                >
                  <ItemImage
                    alt={label}
                    aspectRatio={4 / 5}
                    fit='contain'
                    sizes='(min-width: 640px) 16rem, 45vw'
                    src={entry.imageSrc}
                  />
                  <span
                    aria-hidden='true'
                    className='bg-background/90 absolute right-2 bottom-2 rounded-full p-1.5'
                  >
                    <ExpandIcon className='size-4' />
                  </span>
                </DialogTrigger>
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
                        <CopyButton
                          label='复制完整提示词'
                          size='sm'
                          text={entry.prompt}
                        />
                      </div>
                      <p className='leading-relaxed break-words whitespace-pre-wrap'>
                        {entry.prompt}
                      </p>
                    </div>
                  ) : null}
                </DialogContent>
              </Dialog>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
