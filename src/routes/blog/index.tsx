import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { BlogCover } from '@/components/blog/blog-cover'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import type { BlogPost } from '@/lib/blog'
import {
  blogCategories,
  blogCategory,
  localizedPosts,
  validateBlogSearch,
} from '@/lib/blog'
import { canonicalLinks } from '@/lib/canonical'
import { useLocale } from '@/lib/i18n/use-locale'
import { pageMeta } from '@/lib/site'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

const description = () => m.index_studio_notes_on_portraits_pose_references_()

export const Route = createFileRoute('/blog/')({
  component: BlogIndex,
  head: () => ({
    links: canonicalLinks('blog'),
    meta: pageMeta(m.site_navigation_blog(), description()),
  }),
  validateSearch: validateBlogSearch,
})

function FeaturedPostCard({ post }: { post: BlogPost }) {
  return (
    <Link
      className='bg-background text-foreground ring-border group grid gap-6 rounded-3xl p-4 ring-1 sm:p-5 lg:grid-cols-[1.15fr_1fr] lg:items-stretch'
      params={{ slug: post.slug }}
      to='/blog/$slug'
    >
      <BlogCover
        aspectRatio={16 / 10}
        category={post.category}
        className='aspect-16/10 rounded-2xl ring-0'
        cover={post.cover}
        coverAlt={post.coverAlt}
        coverAspectRatio={post.coverAspectRatio}
        priority
        sizes='(min-width: 1024px) 580px, 100vw'
        title={post.title}
      />
      <div className='flex flex-col justify-between gap-6 py-1 sm:px-1'>
        <div className='space-y-3'>
          <div className='text-muted-foreground flex flex-wrap items-center gap-2 text-xs'>
            <span className='leading-5 font-medium'>
              {post.category
                ? m.index_featured({ v0: blogCategory(post.category) })
                : m.case_gallery_featured()}
            </span>
            {post.readingTime ? <span>{post.readingTime}</span> : null}
          </div>
          <h2 className='font-heading text-2xl font-semibold tracking-tight sm:text-3xl'>
            {post.title}
          </h2>
          <p className='text-muted-foreground text-sm leading-relaxed sm:text-base'>
            {post.description}
          </p>
        </div>
        <div className='flex items-center justify-between gap-4'>
          <time
            className='text-muted-foreground text-xs tabular-nums'
            dateTime={post.date}
          >
            {post.date}
          </time>
          <span
            className={cn(
              buttonVariants({ size: 'sm', variant: 'link' }),
              'border-border text-foreground can-hover:group-hover:underline group-focus-visible:underline'
            )}
          >
            {m.index_read_article()}
            <ArrowRightIcon
              aria-hidden
              className='transition-transform group-hover:translate-x-0.5'
            />
          </span>
        </div>
      </div>
    </Link>
  )
}

function PostGridCard({ post }: { post: BlogPost }) {
  return (
    <Link
      className='bg-card ring-foreground/8 can-hover:hover:ring-foreground/20 can-hover:hover:-translate-y-0.5 group flex flex-col gap-4 rounded-3xl p-3.5 ring-1 transition duration-200 sm:p-4'
      params={{ slug: post.slug }}
      to='/blog/$slug'
    >
      <BlogCover
        aspectRatio={16 / 10}
        category={post.category}
        className='aspect-16/10 rounded-2xl'
        cover={post.cover}
        coverAlt={post.coverAlt}
        coverAspectRatio={post.coverAspectRatio}
        sizes='(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw'
        title={post.title}
      />
      <div className='flex flex-1 flex-col gap-2 px-1 pb-1'>
        <div className='text-muted-foreground flex flex-wrap items-center gap-2 text-xs'>
          {post.category ? (
            <Badge variant='outline'>{blogCategory(post.category)}</Badge>
          ) : null}
          <time className='tabular-nums' dateTime={post.date}>
            {post.date}
          </time>
          {post.readingTime ? (
            <>
              <span aria-hidden>·</span>
              <span>{post.readingTime}</span>
            </>
          ) : null}
        </div>
        <h2 className='font-heading text-lg font-semibold tracking-tight'>
          {post.title}
        </h2>
        <p className='text-muted-foreground line-clamp-2 text-sm leading-relaxed'>
          {post.description}
        </p>
      </div>
    </Link>
  )
}

function BlogIndex() {
  useLocale()
  const blogPosts = localizedPosts()
  const { category } = Route.useSearch()
  const filteredPosts = category
    ? blogPosts.filter((post) => post.category === category)
    : blogPosts
  const featuredPost = category ? null : (filteredPosts[0] ?? null)
  const gridPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts

  return (
    <div className='space-y-8'>
      <header className='flex flex-col gap-6 md:flex-row md:items-end md:justify-between'>
        <div className='space-y-2.5'>
          <p className='text-muted-foreground text-xs tracking-widest'>
            {m.blog_cover_studio_notes()}
          </p>
          <h1 className='font-heading text-3xl font-semibold tracking-tight sm:text-4xl'>
            {m.site_navigation_blog()}
          </h1>
          <p className='text-muted-foreground max-w-xl text-sm sm:text-base'>
            {description()}
          </p>
        </div>

        <nav
          aria-label={m.index_article_categories()}
          className='flex flex-wrap gap-2'
        >
          <Link
            aria-current={category ? undefined : 'page'}
            className={buttonVariants({
              size: 'sm',
              variant: category ? 'outline' : 'default',
            })}
            search={{}}
            to='/blog'
          >
            {m.catalog_browser_all()}
          </Link>
          {blogCategories.map((item) => {
            const active = category === item
            return (
              <Link
                aria-current={active ? 'page' : undefined}
                className={buttonVariants({
                  size: 'sm',
                  variant: active ? 'default' : 'outline',
                })}
                key={item}
                search={{ category: item }}
                to='/blog'
              >
                {blogCategory(item)}
              </Link>
            )
          })}
        </nav>
      </header>

      {filteredPosts.length === 0 ? (
        <div className='bg-card ring-foreground/8 flex flex-col items-center gap-4 rounded-3xl px-6 py-14 text-center ring-1'>
          <p className='font-medium'>
            「{category}
            {m.index_has_no_articles_yet()}
          </p>
          <p className='text-muted-foreground text-sm'>
            {m.index_more_notes_on_this_topic_are_coming_explor()}
          </p>
          <Link
            className={buttonVariants({ size: 'sm', variant: 'outline' })}
            search={{}}
            to='/blog'
          >
            {m.index_view_all_articles()}
          </Link>
        </div>
      ) : (
        <div className='space-y-6'>
          {featuredPost ? <FeaturedPostCard post={featuredPost} /> : null}
          {gridPosts.length > 0 ? (
            <ul className='grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
              {gridPosts.map((post) => (
                <li key={post.slug}>
                  <PostGridCard post={post} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  )
}
