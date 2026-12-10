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

export const NAV_GROUPS = [
  {
    get description() {
      return m.site_navigation_download_references_and_copy_chinese_or_en()
    },
    get heading() {
      return m.site_navigation_portrait_resources()
    },
    get label() {
      return m.site_navigation_library()
    },
    links: [
      {
        icon: ScissorsIcon,
        get summary() {
          return m.blog_tools_explore_three_view_hairstyles_by_length_an()
        },
        get title() {
          return m.blog_tools_hair_library()
        },
        to: '/hair',
      },
      {
        icon: PersonStandingIcon,
        get summary() {
          return m.blog_tools_find_mannequin_references_for_seated_stand()
        },
        get title() {
          return m.blog_tools_pose_library()
        },
        to: '/pose',
      },
      {
        icon: HeartIcon,
        get summary() {
          return m.site_navigation_revisit_the_resources_you_liked()
        },
        get title() {
          return m.site_navigation_my_likes()
        },
        to: '/likes',
      },
    ],
  },
  {
    get description() {
      return m.site_navigation_use_directly_in_your_browser_no_sign_in_re()
    },
    get heading() {
      return m.site_navigation_creative_tools()
    },
    get label() {
      return m.site_navigation_tools()
    },
    links: TOOL_LINKS,
  },
] as const

export function SiteNavigation({ home = false }: { home?: boolean }) {
  const directLinks = home
    ? NAV_GROUPS[0].links.filter((link) => link.to !== '/likes')
    : []
  const groups = home
    ? [{ ...NAV_GROUPS[1], label: NAV_GROUPS[1].heading }]
    : NAV_GROUPS
  const navigationRef = useRef<HTMLElement>(null)
  const activeGroup = useLocation({
    select: ({ maskedLocation, pathname }) => {
      const path = maskedLocation?.pathname ?? pathname
      return NAV_GROUPS.find(({ links }) =>
        links.some(({ to }) => path === to || path.startsWith(`${to}/`))
      )?.label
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
              className='rounded-full'
              render={<Link to={to} />}
            >
              {title}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
        {groups.map(({ description, heading, label, links }) => (
          <NavigationMenuItem key={label}>
            <NavigationMenuTrigger
              aria-current={activeGroup === label ? 'location' : undefined}
              className='aria-[current=location]:bg-muted rounded-full'
            >
              {label}
            </NavigationMenuTrigger>
            <NavigationMenuContent
              className='h-auto max-h-(--available-height) w-3xl max-w-(--available-width) overflow-y-auto overscroll-contain sm:p-3'
              keepMounted
            >
              <div className='mx-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b pt-2 pb-3'>
                <h2 className='text-sm font-semibold'>{heading}</h2>
                <p className='text-muted-foreground text-xs'>{description}</p>
              </div>
              <ul className='grid gap-1 pt-2 md:auto-cols-fr md:grid-flow-col'>
                {links.map(({ icon: Icon, summary, title, to }) => (
                  <li key={to}>
                    <NavigationMenuLink
                      className='aria-[current=page]:bg-muted h-full gap-3'
                      closeOnClick
                      render={
                        <Link
                          activeOptions={{ includeSearch: false }}
                          to={to}
                        />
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
        ))}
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
