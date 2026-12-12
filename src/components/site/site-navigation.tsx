import { Link, useLocation } from '@tanstack/react-router'
import { HeartIcon, PersonStandingIcon, ScissorsIcon } from 'lucide-react'
import { useRef } from 'react'
import { TOOL_LINKS } from '@/components/site/tool-links'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import * as m from '@/paraglide/messages'

export const LIBRARY_LINKS = [
  {
    icon: ScissorsIcon,
    get title() {
      return m.blog_tools_hair_library()
    },
    to: '/hair',
  },
  {
    icon: PersonStandingIcon,
    get title() {
      return m.blog_tools_pose_library()
    },
    to: '/pose',
  },
  {
    icon: HeartIcon,
    get title() {
      return m.site_navigation_my_likes()
    },
    to: '/likes',
  },
] as const

const directLinks = LIBRARY_LINKS.filter(({ to }) => to !== '/likes')

export function SiteNavigation() {
  const navigationRef = useRef<HTMLElement>(null)
  const toolsActive = useLocation({
    select: ({ maskedLocation, pathname }) => {
      const path = maskedLocation?.pathname ?? pathname
      return TOOL_LINKS.some(
        ({ to }) => path === to || path.startsWith(`${to}/`)
      )
    },
  })

  return (
    <NavigationMenu
      align='center'
      aria-label={m.site_navigation_main_navigation()}
      className='hidden h-full max-w-3xl min-w-0 justify-start md:flex'
      positionerProps={{
        anchor: navigationRef,
        'aria-label': m.site_navigation_navigation_submenu(),
        collisionPadding: 12,
        sideOffset: 6,
      }}
      ref={navigationRef}
    >
      <NavigationMenuList className='flex-none gap-1'>
        {directLinks.map(({ title, to }) => (
          <NavigationMenuItem key={to}>
            <NavigationMenuLink
              className='aria-[current=page]:bg-muted rounded-full'
              render={<Link activeOptions={{ includeSearch: false }} to={to} />}
            >
              {title}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
        <NavigationMenuItem>
          <NavigationMenuTrigger
            aria-current={toolsActive ? 'location' : undefined}
            className='aria-[current=location]:bg-muted rounded-full'
          >
            {m.site_navigation_creative_tools()}
          </NavigationMenuTrigger>
          <NavigationMenuContent
            className='h-auto max-h-(--available-height) w-3xl max-w-(--available-width) overflow-y-auto overscroll-contain sm:p-3'
            keepMounted
          >
            <div className='mx-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b pt-2 pb-3'>
              <h2 className='text-sm font-semibold'>
                {m.site_navigation_creative_tools()}
              </h2>
              <p className='text-muted-foreground text-xs'>
                {m.site_navigation_use_directly_in_your_browser_no_sign_in_re()}
              </p>
            </div>
            <ul className='grid gap-1 pt-2 md:auto-cols-fr md:grid-flow-col'>
              {TOOL_LINKS.map(({ icon: Icon, summary, title, to }) => (
                <li key={to}>
                  <NavigationMenuLink
                    className='aria-[current=page]:bg-muted h-full gap-3'
                    closeOnClick
                    render={
                      <Link activeOptions={{ includeSearch: false }} to={to} />
                    }
                  >
                    <span className='bg-card grid size-9 shrink-0 place-items-center rounded-lg border'>
                      <Icon aria-hidden />
                    </span>
                    <span className='grid gap-0.5'>
                      <span className='font-medium'>{title}</span>
                      <span className='text-muted-foreground text-xs'>
                        {summary}
                      </span>
                    </span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink
            className='aria-[current=page]:bg-muted rounded-full'
            render={<Link to='/blog' />}
          >
            {m.site_navigation_blog()}
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
