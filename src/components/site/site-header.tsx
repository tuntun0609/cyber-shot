import { SignInButton, UserButton, useUser } from '@clerk/tanstack-react-start'
import { Link, useLocation } from '@tanstack/react-router'
import { SiteNavigation } from '@/components/site/site-navigation'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useLocale } from '@/lib/i18n/use-locale'
import { SITE_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'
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
        appearance={{ elements: { userButtonAvatarBox: 'size-8' } }}
      />
    )
  }

  return (
    <SignInButton
      forceRedirectUrl={returnTo}
      mode='modal'
      signUpForceRedirectUrl={returnTo}
    >
      <Button>{m.site_header_sign_in()}</Button>
    </SignInButton>
  )
}

export function SiteHeader({ wide = false }: { wide?: boolean }) {
  useLocale()
  return (
    <header className='bg-background/85 sticky top-0 z-30 h-14 border-b backdrop-blur-md'>
      <div
        className={cn(
          'mx-auto flex h-full items-center gap-1 px-4 sm:gap-6',
          wide ? 'md:px-6' : 'max-w-6xl sm:px-6'
        )}
      >
        <Link
          aria-label={m.site_header_home({ v0: String(SITE_NAME) })}
          className='flex shrink-0 items-center gap-2'
          to='/'
        >
          <img
            alt=''
            className='size-7 shrink-0'
            height={28}
            src='/logo.svg'
            width={28}
          />
          <span className='font-heading hidden font-semibold tracking-tight sm:inline'>
            {SITE_NAME}
          </span>
        </Link>
        <SiteNavigation />
        <div className='ml-auto flex shrink-0 items-center gap-1'>
          <LanguagePicker />
          <ThemeToggle />
          <div className='ml-1 flex min-w-8 shrink-0 items-center justify-center'>
            <SiteAccount />
          </div>
        </div>
      </div>
    </header>
  )
}
