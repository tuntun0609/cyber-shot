import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowUpRightIcon } from 'lucide-react'
import { blogPosts } from '@/lib/blog'

const description = '关于人物写真、姿势参考与色彩的创作笔记。'

export const Route = createFileRoute('/blog/')({
  component: BlogIndex,
  head: () => ({
    meta: [
      { title: '博客 · cyber-shot' },
      { name: 'description', content: description },
      { property: 'og:title', content: '博客 · cyber-shot' },
      { property: 'og:description', content: description },
    ],
  }),
})

function BlogIndex() {
  return (
    <>
      <header className='mb-10 space-y-3'>
        <p className='text-muted-foreground text-xs tracking-widest'>
          创作笔记
        </p>
        <h1 className='font-heading text-4xl font-semibold'>博客</h1>
        <p className='text-muted-foreground'>{description}</p>
      </header>
      <ul className='divide-y border-y'>
        {blogPosts.map((post) => (
          <li key={post.slug}>
            <Link
              className='group grid gap-2 py-6'
              params={{ slug: post.slug }}
              to='/blog/$slug'
            >
              <time
                className='text-muted-foreground text-xs tabular-nums'
                dateTime={post.date}
              >
                {post.date}
              </time>
              <h2 className='flex items-baseline justify-between gap-4 text-xl font-semibold group-hover:underline'>
                {post.title}
                <ArrowUpRightIcon aria-hidden className='size-4 shrink-0' />
              </h2>
              <p className='text-muted-foreground text-sm'>
                {post.description}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
