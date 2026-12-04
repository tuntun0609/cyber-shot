import { zhCN } from '@clerk/localizations'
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
import { SITE_NAME } from '@/lib/site'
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
        content: '人物写真素材库：发型与姿势，附中英文提示词与参考图。',
        name: 'description',
      },
      { content: 'website', property: 'og:type' },
      { content: SITE_NAME, property: 'og:site_name' },
      { content: `${SITE_NAME} · 人物写真素材库`, property: 'og:title' },
      {
        content:
          '发型与姿势素材，每条都带中英文提示词与参考图，浏览、复制、下载。',
        property: 'og:description',
      },
      { content: 'zh_CN', property: 'og:locale' },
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
        localization={zhCN}
        signInFallbackRedirectUrl='/admin'
        signInUrl='/sign-in'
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
      <h1 className='text-2xl font-semibold'>找不到这个页面</h1>
      <Link className='w-fit underline' to='/'>
        返回首页
      </Link>
    </main>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang='zh-CN' suppressHydrationWarning>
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
