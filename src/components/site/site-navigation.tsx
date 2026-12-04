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

const NAV_GROUPS = [
  {
    description: '下载参考图，复制中英文提示词。',
    heading: '写真素材',
    label: '资源库',
    links: [
      {
        icon: ScissorsIcon,
        summary: '按长度与风格浏览发型三视图',
        title: '发型库',
        to: '/hair',
      },
      {
        icon: PersonStandingIcon,
        summary: '查找坐姿、站姿与近景的白模参考图',
        title: '姿势库',
        to: '/pose',
      },
      {
        icon: HeartIcon,
        summary: '找回你点过喜欢的素材',
        title: '我的喜欢',
        to: '/likes',
      },
    ],
  },
  {
    description: '无需登录，直接在浏览器中使用。',
    heading: '创作工具',
    label: '工具',
    links: TOOL_LINKS,
  },
] as const

export function SiteNavigation() {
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
      aria-label='主导航'
      className='h-full max-w-3xl min-w-0 justify-start'
      positionerProps={{
        anchor: navigationRef,
        'aria-label': '主导航子菜单',
        collisionPadding: 12,
        sideOffset: 6,
      }}
      ref={navigationRef}
    >
      <NavigationMenuList className='flex-none gap-1'>
        {NAV_GROUPS.map(({ description, heading, label, links }) => (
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
            博客
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
