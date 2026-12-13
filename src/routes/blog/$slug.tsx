import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { TanstackProvider } from 'fumadocs-core/framework/tanstack'
import type { TableOfContents } from 'fumadocs-core/toc'
import { AnchorProvider } from 'fumadocs-core/toc'
import { InlineTOC } from 'fumadocs-ui/components/inline-toc'
import mdxComponents from 'fumadocs-ui/mdx'
import { ArrowLeftIcon } from 'lucide-react'
import type { MDXContent } from 'mdx/types'
import { lazy, Suspense } from 'react'
import { BlogCover } from '@/components/blog/blog-cover'
import { BlogImage } from '@/components/blog/blog-image'
import { BlogPrevNext } from '@/components/blog/blog-prev-next'
import { BlogDesktopToc } from '@/components/blog/blog-toc'
import { BlogRelatedTools } from '@/components/blog/blog-tools'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import type { BlogPost } from '@/lib/blog'
import {
  articleLocales,
  blogCategory,
  getBlogNeighbors,
  localizedPosts,
} from '@/lib/blog'
import { localeLinks } from '@/lib/canonical'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

interface ArticleBodyProps {
  newer: BlogPost | null
  older: BlogPost | null
  post: BlogPost
}

const blogMdxComponents = { ...mdxComponents, img: BlogImage }

const modules = import.meta.glob<{ default: MDXContent; toc: TableOfContents }>(
  '../../../content/blog/*.mdx'
)

const articles = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [
    path,
    lazy(async () => {
      const { default: Content, toc } = await load()
      return {
        default: ({ newer, older, post }: ArticleBodyProps) => (
          <TanstackProvider>
            <AnchorProvider toc={toc}>
              <div className='mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_14.5rem] lg:items-start xl:gap-14'>
                <div className='min-w-0'>
                  {toc.length > 0 && (
                    <div className='mb-8 lg:hidden'>
                      <InlineTOC items={toc}>{m.blog_toc_contents()}</InlineTOC>
                    </div>
                  )}
                  <div
                    className='prose max-w-none [&_h2]:scroll-mt-20 [&_h3]:scroll-mt-20 [&_h4]:scroll-mt-20'
                    lang={LANGUAGE_TAG[post.locale]}
                  >
                    <Content components={blogMdxComponents} />
                  </div>
                  <BlogRelatedTools tools={post.tools} />
                  <BlogPrevNext newer={newer} older={older} />
                </div>
                <BlogDesktopToc items={toc} tools={post.tools} />
              </div>
            </AnchorProvider>
          </TanstackProvider>
        ),
      }
    }),
  ])
)

function ArticleBodySkeleton() {
  return (
    <div className='mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_14.5rem] xl:gap-14'>
      <div className='space-y-4'>
        <Skeleton className='h-5 w-full' />
        <Skeleton className='h-5 w-5/6' />
        <Skeleton className='mt-6 h-7 w-1/3' />
        <Skeleton className='h-5 w-full' />
        <Skeleton className='h-5 w-4/5' />
      </div>
      <div className='hidden space-y-3 lg:block'>
        <Skeleton className='h-4 w-20' />
        <Skeleton className='h-4 w-36' />
        <Skeleton className='h-4 w-32' />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/blog/$slug')({
  component: BlogArticle,
  loader: ({ params }) => {
    const post = localizedPosts().find(({ slug }) => slug === params.slug)
    if (!post) {
      throw notFound()
    }
    const { newer, older } = getBlogNeighbors(post.slug)
    return { newer, older, post }
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post
    if (!post) {
      return { meta: [] }
    }
    return {
      links: localeLinks(
        post.locale,
        articleLocales(post.slug),
        'blog',
        post.slug
      ),
      meta: [
        ...pageMeta(
          post.title,
          post.description,
          post.cover
            ? { alt: post.coverAlt ?? post.title, src: post.cover }
            : undefined
        ),
        { content: 'article', property: 'og:type' },
      ],
    }
  },
})

function BlogArticle() {
  const { newer, older, post } = Route.useLoaderData()
  const locale = useLocale()
  const ArticleBody = articles[`../../../content/blog/${post.filename}`]

  return (
    <article className='mx-auto max-w-5xl'>
      <header className='space-y-4'>
        {locale !== post.locale && (
          <p className='text-muted-foreground text-sm' role='note'>
            {m.blog_fallback()}
          </p>
        )}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <Link
            className='text-muted-foreground can-hover:hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors'
            search={{}}
            to='/blog'
          >
            <ArrowLeftIcon aria-hidden className='size-4' />
            {m.site_navigation_blog()}
          </Link>
          <div className='text-muted-foreground flex flex-wrap items-center gap-2 text-xs'>
            {post.category ? (
              <Link search={{ category: post.category }} to='/blog'>
                <Badge variant='secondary'>{blogCategory(post.category)}</Badge>
              </Link>
            ) : null}
            <time className='tabular-nums' dateTime={post.date}>
              {post.date}
            </time>
            {post.readingTime ? (
              <>
                <span aria-hidden>·</span>
                <span>
                  {m.page_slug_about()} {post.readingTime}
                </span>
              </>
            ) : null}
          </div>
        </div>
        <h1
          className='font-heading text-3xl font-semibold tracking-tight sm:text-4xl'
          lang={LANGUAGE_TAG[post.locale]}
        >
          {post.title}
        </h1>
        <p
          className='text-muted-foreground text-base leading-relaxed sm:text-lg'
          lang={LANGUAGE_TAG[post.locale]}
        >
          {post.description}
        </p>
      </header>

      {post.cover ? (
        <BlogCover
          aspectRatio={21 / 9}
          category={post.category}
          className='mt-8 aspect-16/9 rounded-3xl sm:aspect-21/9'
          cover={post.cover}
          coverAlt={post.coverAlt}
          coverAspectRatio={post.coverAspectRatio}
          priority
          sizes='(min-width: 1024px) 1024px, 100vw'
          title={post.title}
        />
      ) : null}

      <Suspense fallback={<ArticleBodySkeleton />}>
        <ArticleBody newer={newer} older={older} post={post} />
      </Suspense>
    </article>
  )
}
