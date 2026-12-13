import handler, { createServerEntry } from '@tanstack/react-start/server-entry'
import { blockCrawler } from './lib/crawlers'
import { legacyRedirect, pathLocale } from './lib/i18n/routing'
import { paraglideMiddleware } from './paraglide/server'

export default createServerEntry({
  fetch(request) {
    const response = blockCrawler(request) ?? legacyRedirect(request)
    if (response) {
      return response
    }
    if (!pathLocale(new URL(request.url).pathname)) {
      return handler.fetch(request)
    }
    return paraglideMiddleware(request, () => handler.fetch(request))
  },
})
