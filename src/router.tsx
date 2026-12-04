import {
  createRouter,
  defaultParseSearch,
  defaultStringifySearch,
} from '@tanstack/react-router'
import { RouteError } from '@/components/site/route-error'
import { isPublicPath, localizedPath, unprefix } from '@/lib/i18n/routing'
import { getLocale } from '@/paraglide/runtime'
import { routeTree } from './routeTree.gen'

const FILTER_KEYS = ['g', 'q', 't'] as const

function parseSearch(search: string) {
  const parsed: Record<string, unknown> = { ...defaultParseSearch(search) }
  const raw = new URLSearchParams(search)
  for (const key of FILTER_KEYS) {
    const value = raw.get(key)
    if (value !== null) {
      parsed[key] = value
    }
  }
  return parsed
}

function stringifySearch(search: Record<string, unknown>) {
  const params = new URLSearchParams(defaultStringifySearch(search))
  for (const key of FILTER_KEYS) {
    const value = search[key]
    if (typeof value === 'string') {
      params.set(key, value)
    }
  }
  const result = params.toString()
  return result ? `?${result}` : ''
}

export function getRouter() {
  return createRouter({
    defaultErrorComponent: RouteError,
    parseSearch,
    routeTree,
    rewrite: {
      input: ({ url }) => {
        const path = unprefix(url.pathname)
        if (isPublicPath(path)) {
          url.pathname = path
        }
        return url
      },
      output: ({ url }) => {
        if (isPublicPath(url.pathname)) {
          url.pathname = localizedPath(url.pathname, getLocale())
        }
        return url
      },
    },
    scrollRestoration: true,
    stringifySearch,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
