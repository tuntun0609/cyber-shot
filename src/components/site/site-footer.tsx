import { Link } from '@tanstack/react-router'
import { useLocale } from '@/lib/i18n/use-locale'
import { SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'

const PRODUCT_HUNT_BADGE =
  'https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1358406'
const BETTER_LAUNCH_BADGE =
  'https://betterlaunch.app/api/badges/portraitbase?kind=featured&v=4'

export function SiteFooter() {
  useLocale()
  return (
    <footer className='border-t'>
      <div className='text-muted-foreground mx-auto grid max-w-6xl gap-x-6 gap-y-3 px-4 py-8 text-sm sm:px-6 md:grid-cols-[1fr_auto]'>
        <div className='flex flex-col gap-3 md:col-start-1 md:row-span-2 md:self-center'>
          <span>
            {SITE_NAME} {m.site_footer_portrait_resource_library()}
          </span>
          <nav
            aria-label={m.site_footer_footer_navigation()}
            className='flex flex-wrap gap-x-4 gap-y-2'
          >
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              to='/hair'
            >
              {m.blog_tools_hair_library()}
            </Link>
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              to='/pose'
            >
              {m.blog_tools_pose_library()}
            </Link>
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              to='/tools/color'
            >
              {m.color_tool_color_analysis()}
            </Link>
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              to='/tools/prompt'
            >
              {m.prompt_tool_prompt_builder()}
            </Link>
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              to='/tools/lens'
            >
              {m.lens_tool_lens_comparison()}
            </Link>
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              search={{}}
              to='/blog'
            >
              {m.site_navigation_blog()}
            </Link>
            <Link
              className='can-hover:hover:text-foreground transition-colors'
              to='/privacy'
            >
              {m.site_footer_privacy_policy()}
            </Link>
          </nav>
        </div>
        <div className='flex max-w-full flex-col items-start gap-3 md:col-start-2 md:row-span-2 md:row-start-1 md:self-center'>
          <a
            className='focus-visible:ring-ring w-52 max-w-full rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2'
            href='https://www.producthunt.com/products/portraitbase?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-portraitbase'
            rel='noopener noreferrer'
            target='_blank'
          >
            {['light', 'dark'].map((theme) => (
              <img
                alt={m.site_footer_product_hunt({ name: SITE_NAME })}
                className={
                  theme === 'light' ? 'dark:hidden' : 'hidden dark:block'
                }
                height={54}
                key={theme}
                loading='lazy'
                referrerPolicy='no-referrer'
                src={`${PRODUCT_HUNT_BADGE}&theme=${theme}`}
                width={250}
              />
            ))}
          </a>
          <a
            className='focus-visible:ring-ring max-w-full rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2'
            href='https://betterlaunch.app/p/portraitbase'
            rel='noopener noreferrer'
            target='_blank'
          >
            {['light', 'dark'].map((theme) => (
              <img
                alt={m.site_footer_better_launch({ name: SITE_NAME })}
                className={
                  theme === 'light' ? 'dark:hidden' : 'hidden dark:block'
                }
                height={72}
                key={theme}
                loading='lazy'
                referrerPolicy='no-referrer'
                src={`${BETTER_LAUNCH_BADGE}&theme=${theme}`}
                width={196}
              />
            ))}
          </a>
        </div>
      </div>
    </footer>
  )
}
