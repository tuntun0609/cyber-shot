import { Link } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardCopyIcon,
  DownloadIcon,
  LanguagesIcon,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { ItemImage } from '@/components/catalog/item-image'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { TOOL_LINKS } from '@/components/site/tool-links'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { localizedPosts } from '@/lib/blog'
import type { HomeSection } from '@/lib/catalog/home.functions'
import { tagName } from '@/lib/catalog/translations'
import { itemImageAlt } from '@/lib/catalog/view'
import { LANGUAGE_TAG } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

interface HomeData {
  hair: HomeSection
  pose: HomeSection
}

const FEATURES: {
  description: string
  icon: ComponentType<{ className?: string }>
  title: string
}[] = [
  {
    get description() {
      return m.home_page_every_resource_comes_with_chinese_and_engl()
    },
    icon: LanguagesIcon,
    get title() {
      return m.home_page_chinese_and_english_prompts()
    },
  },
  {
    get description() {
      return m.home_page_copy_straight_from_a_card_without_opening_()
    },
    icon: ClipboardCopyIcon,
    get title() {
      return m.home_page_one_click_copy()
    },
  },
  {
    get description() {
      return m.home_page_download_three_view_hairstyle_references_a()
    },
    icon: DownloadIcon,
    get title() {
      return m.home_page_download_references()
    },
  },
]

function EntryCard({
  description,
  section,
  title,
  to,
  verb,
}: {
  description: string
  section: HomeSection
  title: string
  to: '/hair' | '/pose'
  verb: string
}) {
  return (
    <Link
      className='bg-card can-hover:hover:ring-foreground/20 can-hover:hover:-translate-y-0.5 ring-foreground/8 grid content-start gap-5 rounded-3xl p-5 ring-1 transition duration-200'
      to={to}
    >
      <ul className='grid grid-cols-4 gap-2'>
        {section.items.map((item) => {
          const ratio = item.thumbAspectRatio ?? 3 / 4
          return (
            <li
              className='bg-muted ring-foreground/10 relative aspect-3/4 overflow-hidden rounded-lg ring-1'
              key={item.id}
            >
              <ItemImage
                alt={itemImageAlt(item)}
                aspectRatio={ratio}
                className={cn(
                  item.category === 'pose'
                    ? 'bg-white object-contain'
                    : 'object-cover'
                )}
                sizes='(min-width: 1024px) 12vw, (min-width: 640px) 20vw, 20vw'
                src={item.thumbSrc}
              />
            </li>
          )
        })}
      </ul>
      <div className='flex items-baseline justify-between gap-4'>
        <h2 className='text-xl font-semibold tracking-tight'>{title}</h2>
        <span className='text-muted-foreground text-xs tabular-nums'>
          {section.count} {m.catalog_browser_items()}
        </span>
      </div>
      <p className='text-muted-foreground -mt-2 text-sm'>{description}</p>
      <ul
        aria-label={m.home_page_popular_tags()}
        className='flex flex-wrap gap-1.5'
      >
        {section.tags.map((tag) => (
          <li key={tag.id}>
            <Badge variant='outline'>{tagName(tag)}</Badge>
          </li>
        ))}
      </ul>
      <span className='inline-flex items-center gap-1.5 text-sm font-medium'>
        {verb}
        <ArrowRightIcon className='size-4' />
      </span>
    </Link>
  )
}

export function HomePage({ data }: { data: HomeData }) {
  const latestPosts = localizedPosts(useLocale()).slice(0, 2)
  return (
    <>
      <SiteHeader />
      <main>
        <section className='mx-auto max-w-6xl px-4 pt-12 pb-10 text-center sm:px-6 sm:pt-20 sm:pb-14'>
          <Badge className='mb-5' variant='outline'>
            {m.home_page_portrait_resource_library()}
          </Badge>
          <h1 className='text-4xl font-semibold tracking-tight text-balance sm:text-6xl'>
            {m.home_page_for_your_next_portrait()}
            <br />
            {m.home_page_find_the_hair_and_pose()}
          </h1>
          <p className='text-muted-foreground mx-auto mt-4 max-w-xl text-balance sm:text-lg'>
            {m.home_page_browse_references_copy_chinese_or_english_()}
          </p>
          <div className='mt-8 flex flex-wrap justify-center gap-3'>
            <Link className={buttonVariants({ size: 'lg' })} to='/hair'>
              {m.home_page_browse_hairstyles()}
              <ArrowRightIcon />
            </Link>
            <Link
              className={buttonVariants({ size: 'lg', variant: 'outline' })}
              to='/pose'
            >
              {m.home_page_browse_poses()}
              <ArrowRightIcon />
            </Link>
          </div>
          <p className='text-muted-foreground mt-5 text-xs'>
            {m.home_page_no_image_generation_no_sign_in_required_fr()}
          </p>
        </section>

        <section className='mx-auto max-w-6xl px-4 pb-12 sm:px-6'>
          <div className='grid gap-5 md:grid-cols-2'>
            <EntryCard
              description={m.home_page_long_short_and_curly_hairstyles_for_everyo()}
              section={data.hair}
              title={m.blog_tools_hair_library()}
              to='/hair'
              verb={m.home_page_browse_hairstyles()}
            />
            <EntryCard
              description={m.home_page_seated_standing_and_close_up_poses_drawn_a()}
              section={data.pose}
              title={m.blog_tools_pose_library()}
              to='/pose'
              verb={m.home_page_browse_poses()}
            />
          </div>
          <div className='mt-5 grid gap-5 md:grid-cols-2'>
            {TOOL_LINKS.map(({ description, icon: Icon, title, to }) => (
              <Link
                className='bg-card ring-foreground/8 can-hover:hover:ring-foreground/20 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 ring-1 transition-colors'
                key={to}
                to={to}
              >
                <div className='flex items-start gap-3'>
                  <Icon className='mt-1 size-5 shrink-0' />
                  <div>
                    <h2 className='text-xl font-semibold'>{title}</h2>
                    <p className='text-muted-foreground mt-2 text-sm'>
                      {description}
                    </p>
                  </div>
                </div>
                <span className='inline-flex items-center gap-1.5 text-sm font-medium'>
                  {m.home_page_open_tool()}{' '}
                  <ArrowRightIcon className='size-4' />
                </span>
              </Link>
            ))}
            <section className='bg-card ring-foreground/8 rounded-3xl p-5 ring-1'>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <h2 className='flex items-center gap-3 text-xl font-semibold'>
                  <BookOpenIcon aria-hidden className='size-5' />
                  {m.blog_cover_studio_notes()}
                </h2>
                <Link
                  className='inline-flex items-center gap-1.5 text-sm font-medium hover:underline'
                  search={{}}
                  to='/blog'
                >
                  {m.index_view_all_articles()}
                  <ArrowRightIcon aria-hidden className='size-4' />
                </Link>
              </div>
              <ul className='mt-3 divide-y'>
                {latestPosts.map((post) => (
                  <li key={post.slug}>
                    <Link
                      className='block py-2 text-sm hover:underline'
                      lang={LANGUAGE_TAG[post.locale]}
                      params={{ slug: post.slug }}
                      to='/blog/$slug'
                    >
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </section>

        <section className='mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6'>
          <h2 className='text-center text-2xl font-semibold tracking-tight'>
            {m.home_page_ready_to_use()}
          </h2>
          <p className='text-muted-foreground mt-2 mb-8 text-center'>
            {m.home_page_browse_resources_analyze_colors_and_build_()}
          </p>
          <ul className='grid gap-5 md:grid-cols-3'>
            {FEATURES.map(({ description, icon: Icon, title }) => (
              <li
                className='bg-card ring-foreground/8 rounded-3xl p-5 ring-1'
                key={title}
              >
                <span className='bg-primary text-primary-foreground mb-3 grid size-9 place-items-center rounded-full'>
                  <Icon className='size-4' />
                </span>
                <h3 className='mb-1 font-medium'>{title}</h3>
                <p className='text-muted-foreground text-sm'>{description}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
