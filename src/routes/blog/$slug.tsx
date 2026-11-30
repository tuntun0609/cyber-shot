import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { TanstackProvider } from 'fumadocs-core/framework/tanstack'
import type { TableOfContents } from 'fumadocs-core/toc'
import { InlineTOC } from 'fumadocs-ui/components/inline-toc'
import mdxComponents from 'fumadocs-ui/mdx'
import type { MDXContent } from 'mdx/types'
import { lazy } from 'react'
import { blogPosts } from '@/lib/blog'

const modules = import.meta.glob<{ default: MDXContent; toc: TableOfContents }>(
  '../../../content/blog/*.mdx'
)
const articles = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [
    path,
    lazy(async () => {
      const { default: Content, toc } = await load()
      return {
        default: () => (
          <TanstackProvider>
            {toc.length > 0 && <InlineTOC items={toc}>本文目录</InlineTOC>}
            <div className='prose mt-8 max-w-none'>
              <Content components={mdxComponents} />
            </div>
          </TanstackProvider>
        ),
      }
    }),
  ])
)

export const Route = createFileRoute('/blog/$slug')({
  component: BlogArticle,
  loader: ({ params }) => {
    const post = blogPosts.find(({ slug }) => slug === params.slug)
    if (!post) {
      throw notFound()
    }
    return post
  },
  head: ({ loaderData: post }) => ({
    meta: post
      ? [
          { title: `${post.title} · cyber-shot` },
          { name: 'description', content: post.description },
          { property: 'og:type', content: 'article' },
          { property: 'og:title', content: post.title },
          { property: 'og:description', content: post.description },
        ]
      : [],
  }),
})

function BlogArticle() {
  const post = Route.useLoaderData()
  const Content = articles[`../../../content/blog/${post.slug}.mdx`]
  return (
    <article>
      <header className='mb-8 space-y-4'>
        <div className='text-muted-foreground flex items-center gap-3 text-sm'>
          <Link className='underline underline-offset-4' to='/blog'>
            博客
          </Link>
          <span aria-hidden>/</span>
          <time dateTime={post.date}>{post.date}</time>
        </div>
        <h1 className='font-heading text-3xl font-semibold sm:text-4xl'>
          {post.title}
        </h1>
        <p className='text-muted-foreground leading-relaxed'>
          {post.description}
        </p>
      </header>
      <Content />
    </article>
  )
}
