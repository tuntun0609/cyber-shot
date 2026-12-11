import { SignIn } from '@clerk/tanstack-react-start'
import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { ADMIN_FORBIDDEN_HREF, getAdminReturnTo } from '@/lib/admin/auth/access'
import { loadAdminAccess } from '@/lib/admin/auth/auth.functions'
import { localizedPath, publicReturnTo } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import { pageTitle, SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'

export const Route = createFileRoute('/sign-in/$')({
  beforeLoad: async ({ search }) => {
    const adminTarget =
      search.redirect_url && getAdminReturnTo(search.redirect_url)
    const admin = adminTarget && adminTarget === search.redirect_url
    const returnTo = admin
      ? adminTarget
      : publicReturnTo(search.redirect_url, getLocale())
    if (!admin) {
      return { returnTo }
    }
    const access = await loadAdminAccess()
    if (access === 'admin') {
      throw redirect({ href: returnTo })
    }
    if (access === 'forbidden') {
      throw redirect({ href: ADMIN_FORBIDDEN_HREF })
    }
    return { returnTo }
  },
  component: SignInPage,
  head: () => ({
    meta: [
      { title: pageTitle(m.site_header_sign_in()) },
      { content: 'noindex, nofollow', name: 'robots' },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    redirect_url:
      typeof search.redirect_url === 'string' ? search.redirect_url : undefined,
  }),
})

function SignInPage() {
  const { returnTo } = Route.useRouteContext()
  const locale = useLocale()
  return (
    <main className='flex min-h-svh flex-col items-center justify-center gap-6 p-4'>
      <Link
        className='font-heading flex items-center gap-2 font-semibold'
        to='/'
      >
        <img alt='' className='size-8' height={32} src='/logo.svg' width={32} />
        {SITE_NAME}
      </Link>
      <SignIn
        forceRedirectUrl={returnTo}
        path={localizedPath('/sign-in', locale)}
        routing='path'
      />
      <Link className='text-muted-foreground text-sm underline' to='/'>
        {m.sign_in___back_to_the_library()}
      </Link>
    </main>
  )
}
