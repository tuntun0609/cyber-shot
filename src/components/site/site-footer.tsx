import { Link } from '@tanstack/react-router'
import { useLocale } from '@/lib/i18n/use-locale'
import { SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'

export function SiteFooter() {
  useLocale()
  return (
    <footer className='border-t'>
      <div className='text-muted-foreground mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm sm:px-6'>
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
    </footer>
  )
}
