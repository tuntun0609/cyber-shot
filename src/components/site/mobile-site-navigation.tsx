import { Popover } from '@base-ui/react/popover'
import { Link, useLocation } from '@tanstack/react-router'
import { BookOpenIcon, ChevronRightIcon, MenuIcon, XIcon } from 'lucide-react'
import type { ReactNode, RefObject } from 'react'
import { useCallback, useEffect, useRef } from 'react'
import { LanguagePicker } from '@/components/site/language-picker'
import { LIBRARY_LINKS } from '@/components/site/site-navigation'
import { TOOL_LINKS } from '@/components/site/tool-links'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { useIsMobile } from '@/hooks/use-mobile'
import * as m from '@/paraglide/messages'

const rowClass =
  'hover:bg-muted aria-[current=page]:bg-muted flex min-h-11 items-center gap-3 rounded-lg px-2.5 text-sm font-medium'
const headingClass = 'text-muted-foreground mb-1.5 text-xs font-medium'

export function MobileSiteNavigation({
  account,
  anchor,
}: {
  account: ReactNode
  anchor: RefObject<HTMLElement | null>
}) {
  const actions = useRef<Popover.Root.Actions | null>(null)
  const isMobile = useIsMobile()
  const pathname = useLocation({
    select: ({ maskedLocation, pathname: path }) =>
      maskedLocation?.pathname ?? path,
  })
  const close = useCallback(() => actions.current?.close(), [])
  useEffect(() => {
    if (!isMobile) {
      close()
    }
  }, [close, isMobile])
  return (
    <Popover.Root actionsRef={actions} key={pathname}>
      <Popover.Trigger
        aria-label={m.site_navigation_main_navigation()}
        className='group grid size-11 place-items-center rounded-full md:hidden'
      >
        <span className='bg-secondary grid size-9 place-items-center rounded-full'>
          <MenuIcon aria-hidden className='size-5 group-aria-expanded:hidden' />
          <XIcon
            aria-hidden
            className='hidden size-5 group-aria-expanded:block'
          />
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Backdrop className='fixed inset-x-0 top-(--site-header-height) bottom-0 z-40 bg-black/20' />
        <Popover.Positioner
          anchor={anchor}
          className='z-50 w-(--anchor-width)'
          collisionAvoidance={{ side: 'none' }}
          collisionPadding={0}
          positionMethod='fixed'
        >
          <Popover.Popup
            aria-label={m.site_navigation_main_navigation()}
            className='site-mobile-menu bg-popover text-popover-foreground max-h-(--available-height) overflow-y-auto overscroll-contain border-b p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg'
          >
            <nav aria-label={m.site_navigation_main_navigation()}>
              <div className='flex items-center justify-between'>
                <h2 className={headingClass}>{m.site_navigation_library()}</h2>
                {account}
              </div>
              <div className='grid grid-cols-3 gap-1.5'>
                {LIBRARY_LINKS.map(({ icon: Icon, title, to }) => (
                  <Link
                    activeOptions={{ includeSearch: false }}
                    className='bg-card hover:bg-muted aria-[current=page]:bg-accent flex min-h-17 flex-col items-start justify-center gap-2 rounded-lg border p-2.5 text-sm leading-tight font-medium wrap-anywhere'
                    key={to}
                    onClick={close}
                    to={to}
                  >
                    <Icon aria-hidden className='size-[18px]' />
                    {title}
                  </Link>
                ))}
              </div>
              <h2 className={`${headingClass} mt-4`}>
                {m.site_navigation_creative_tools()}
              </h2>
              {TOOL_LINKS.map(({ icon: Icon, title, to }) => (
                <Link
                  activeOptions={{ includeSearch: false }}
                  className={rowClass}
                  key={to}
                  onClick={close}
                  to={to}
                >
                  <Icon aria-hidden className='size-[18px]' />
                  {title}
                  <ChevronRightIcon
                    aria-hidden
                    className='text-muted-foreground ml-auto size-4'
                  />
                </Link>
              ))}
              <div className='mt-1.5 border-y py-1'>
                <Link className={rowClass} onClick={close} to='/blog'>
                  <BookOpenIcon aria-hidden className='size-[18px]' />
                  {m.site_navigation_blog()}
                  <ChevronRightIcon
                    aria-hidden
                    className='text-muted-foreground ml-auto size-4'
                  />
                </Link>
              </div>
              <div className='mt-3 grid grid-cols-2 gap-2.5'>
                <LanguagePicker mobile />
                <ThemeToggle mobile />
              </div>
            </nav>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
