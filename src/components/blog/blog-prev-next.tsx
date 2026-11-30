import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import type { BlogPost } from '@/lib/blog'

export function BlogPrevNext({
  newer,
  older,
}: {
  newer: BlogPost | null
  older: BlogPost | null
}) {
  if (!(older || newer)) {
    return (
      <div className='mt-12 border-t pt-8'>
        <Link
          className='text-muted-foreground can-hover:hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors'
          to='/blog'
        >
          <ArrowLeftIcon aria-hidden className='size-4' />
          返回全部博客
        </Link>
      </div>
    )
  }

  return (
    <nav
      aria-label='上下篇文章'
      className='mt-12 grid gap-4 border-t pt-8 sm:grid-cols-2'
    >
      {older ? (
        <Link
          className='bg-card ring-foreground/8 can-hover:hover:ring-foreground/20 group flex flex-col gap-1.5 rounded-2xl p-4 ring-1 transition-colors'
          params={{ slug: older.slug }}
          to='/blog/$slug'
        >
          <span className='text-muted-foreground inline-flex items-center gap-1 text-xs'>
            <ArrowLeftIcon aria-hidden className='size-3.5' />
            上一篇
          </span>
          <span className='font-medium group-hover:underline'>
            {older.title}
          </span>
        </Link>
      ) : (
        <div className='bg-card/50 ring-foreground/6 flex flex-col gap-1.5 rounded-2xl p-4 ring-1'>
          <span className='text-muted-foreground text-xs'>上一篇</span>
          <span className='text-muted-foreground text-sm'>已是最早文章</span>
        </div>
      )}

      {newer ? (
        <Link
          className='bg-card ring-foreground/8 can-hover:hover:ring-foreground/20 group flex flex-col items-end gap-1.5 rounded-2xl p-4 text-right ring-1 transition-colors'
          params={{ slug: newer.slug }}
          to='/blog/$slug'
        >
          <span className='text-muted-foreground inline-flex items-center gap-1 text-xs'>
            下一篇
            <ArrowRightIcon aria-hidden className='size-3.5' />
          </span>
          <span className='font-medium group-hover:underline'>
            {newer.title}
          </span>
        </Link>
      ) : (
        <div className='bg-card/50 ring-foreground/6 flex flex-col items-end gap-1.5 rounded-2xl p-4 text-right ring-1'>
          <span className='text-muted-foreground text-xs'>下一篇</span>
          <span className='text-muted-foreground text-sm'>已是最新文章</span>
        </div>
      )}
    </nav>
  )
}
