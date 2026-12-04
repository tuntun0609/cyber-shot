import handler, { createServerEntry } from '@tanstack/react-start/server-entry'
import { legacyRedirect, pathLocale } from './lib/i18n/routing'
import { paraglideMiddleware } from './paraglide/server'

export default createServerEntry({
  fetch(request) {
    const redirect = legacyRedirect(request)
    if (redirect) {
      return redirect
    }
    if (!pathLocale(new URL(request.url).pathname)) {
      return handler.fetch(request)
    }
    return paraglideMiddleware(request, () => handler.fetch(request))
  },
})
