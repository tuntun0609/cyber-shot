import { clerkMiddleware } from '@clerk/tanstack-react-start/server'
import { createCsrfMiddleware, createStart } from '@tanstack/react-start'
import { getEnv } from '@/lib/env'
import { fetchServerFunction } from '@/lib/fetch-server-function'
import { localizedPath, pathLocale } from '@/lib/i18n/routing'

export const startInstance = createStart(() => ({
  requestMiddleware: [
    createCsrfMiddleware({
      filter: (context) => context.handlerType === 'serverFn',
    }),
    clerkMiddleware(({ url }) => {
      const env = getEnv()
      const locale = pathLocale(url.pathname) ?? 'zh'
      return {
        authorizedParties: [url.origin],
        publishableKey: env.CLERK_PUBLISHABLE_KEY,
        secretKey: env.CLERK_SECRET_KEY,
        signInFallbackRedirectUrl: localizedPath('/', locale),
        signInUrl: localizedPath('/sign-in', locale),
      }
    }),
  ],
  serverFns: { fetch: fetchServerFunction },
}))
