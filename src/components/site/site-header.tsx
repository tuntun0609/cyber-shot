import { SignInButton, UserButton, useUser } from '@clerk/tanstack-react-start'
import { Link, useLocation } from '@tanstack/react-router'
import { HeartIcon } from 'lucide-react'
import { useRef } from 'react'
import { MobileSiteNavigation } from '@/components/site/mobile-site-navigation'
import { SiteNavigation } from '@/components/site/site-navigation'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useLocale } from '@/lib/i18n/use-locale'
import { SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { LanguagePicker } from './language-picker'

function SiteAccount() {
  const { isLoaded, isSignedIn } = useUser()
  const returnTo = useLocation({
    select: (location) => (location.maskedLocation ?? location).publicHref,
  })

  if (!isLoaded) {
    return <Skeleton aria-hidden className='size-8 rounded-full' />
  }

  if (isSignedIn) {
    return (
      <UserButton
        appearance={{
          elements: {
            userButtonAvatarBox: 'size-8',
            userButtonTrigger: {
              '@media (width < 48rem)': {
                justifyContent: 'center',
                minHeight: '2.75rem',
                minWidth: '2.75rem',
              },
            },
          },
        }}
      />
    )
  }

  return (
    <SignInButton
      forceRedirectUrl={returnTo}
      mode='modal'
      signUpForceRedirectUrl={returnTo}
    >
      <Button className='max-md:h-11 max-md:min-w-11 max-md:border-y-[6px]'>
        {m.site_header_sign_in()}
      </Button>
    </SignInButton>
  )
}

export function SiteHeader() {
  useLocale()
  const header = useRef<HTMLElement>(null)
  return (
    <header
      className='bg-background/85 sticky top-0 z-30 h-(--site-header-height) border-b backdrop-blur-md'
      ref={header}
    >
      <div className='mx-auto flex h-full max-w-[1200px] items-center gap-1 px-4 sm:px-6 md:gap-2 min-[50rem]:gap-6 lg:gap-8'>
        <Link
          aria-label={m.site_header_home({ v0: String(SITE_NAME) })}
          className='flex shrink-0 items-center gap-2 max-md:min-h-11'
          to='/'
        >
          <img
            alt=''
            className='size-7 shrink-0'
            height={28}
            src='/logo.svg'
            width={28}
          />
          <span className='font-heading text-lg font-semibold tracking-tight'>
            {SITE_NAME}
          </span>
        </Link>
        <SiteNavigation />
        <div className='ml-auto flex shrink-0 items-center gap-1'>
          <Link
            aria-label={m.site_navigation_my_likes()}
            className={buttonVariants({
              size: 'icon-lg',
              variant: 'ghost',
              className: 'aria-[current=page]:bg-muted max-md:size-11',
            })}
            title={m.site_navigation_my_likes()}
            to='/likes'
          >
            <HeartIcon aria-hidden className='size-[18px]' />
          </Link>
          <span
            aria-hidden
            className='bg-border mx-2 hidden h-4 w-px lg:block'
          />
          <div className='hidden md:flex'>
            <LanguagePicker />
          </div>
          <ThemeToggle />
          <div className='ml-1 flex min-w-8 shrink-0 items-center justify-center max-md:hidden'>
            <SiteAccount />
          </div>
          <MobileSiteNavigation account={<SiteAccount />} anchor={header} />
        </div>
      </div>
    </header>
  )
}
