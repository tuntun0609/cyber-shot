import { enUS, jaJP, zhCN } from '@clerk/localizations'
import { ClerkProvider } from '@clerk/tanstack-react-start'
import { shadcn } from '@clerk/ui/themes'
import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import type { ReactNode } from 'react'
import { GoogleAnalytics } from '@/components/site/google-analytics'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { getEnv } from '@/lib/env'
import { LANGUAGE_TAG, localizedPath } from '@/lib/i18n/routing'
import { useLocale } from '@/lib/i18n/use-locale'
import { SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'
import '@/styles/globals.css'

const loadMeasurementId = createServerFn().handler(
  () => getEnv().GA_MEASUREMENT_ID ?? null
)

export const Route = createRootRoute({
  component: RootLayout,
  loader: () => loadMeasurementId(),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => ({
    scripts: loaderData
      ? [
          {
            children:
              'window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments)}',
          },
        ]
      : [],
    meta: [
      { charSet: 'utf-8' },
      { content: 'width=device-width, initial-scale=1', name: 'viewport' },
      { title: SITE_NAME },
      {
        content: m.page__root_portrait_hairstyles_and_poses_with_referen(),
        name: 'description',
      },
      { content: 'website', property: 'og:type' },
      { content: SITE_NAME, property: 'og:site_name' },
      {
        content: m.page__root_portrait_resource_library({
          v0: String(SITE_NAME),
        }),
        property: 'og:title',
      },
      {
        content: m.page__root_browse_hairstyles_and_poses_copy_chinese_a(),
        property: 'og:description',
      },
      {
        content: { zh: 'zh_CN', ja: 'ja_JP', en: 'en_US' }[getLocale()],
        property: 'og:locale',
      },
      { content: 'summary', name: 'twitter:card' },
    ],
    links: [
      { href: '/logo.svg', rel: 'icon', type: 'image/svg+xml' },
      { href: 'https://fonts.googleapis.com', rel: 'preconnect' },
      {
        crossOrigin: 'anonymous',
        href: 'https://fonts.gstatic.com',
        rel: 'preconnect',
      },
      {
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400..700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap',
        rel: 'stylesheet',
      },
    ],
  }),
  notFoundComponent: NotFoundPage,
  shellComponent: RootDocument,
})

function RootLayout() {
  const locale = useLocale()
  const measurementId = Route.useLoaderData()
  return (
    <ThemeProvider
      attribute='class'
      defaultTheme='system'
      disableTransitionOnChange
      enableSystem
    >
      <ClerkProvider
        appearance={{
          signIn: {
            elements: {
              modalBackdrop: { paddingBlock: '1rem' },
              modalContent: { margin: 'auto 0' },
            },
          },
          theme: shadcn,
        }}
        localization={{ zh: zhCN, ja: jaJP, en: enUS }[locale]}
        signInFallbackRedirectUrl={localizedPath('/', locale)}
        signInUrl={localizedPath('/sign-in', locale)}
      >
        {measurementId ? (
          <GoogleAnalytics measurementId={measurementId}>
            <Outlet />
          </GoogleAnalytics>
        ) : (
          <Outlet />
        )}
        <Toaster position='bottom-center' />
      </ClerkProvider>
    </ThemeProvider>
  )
}

function NotFoundPage() {
  return (
    <main className='mx-auto grid max-w-6xl gap-4 px-4 py-10 sm:px-6'>
      <h1 className='text-2xl font-semibold'>
        {m.page__root_page_not_found()}
      </h1>
      <Link className='w-fit underline' to='/'>
        {m.route_error_back_to_home()}
      </Link>
    </main>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang={LANGUAGE_TAG[useLocale()]} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
