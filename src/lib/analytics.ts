declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    [key: `ga-disable-${string}`]: boolean
  }
}

let initialized = false
let previousPage = ''

function referringOrigin() {
  if (!document.referrer) {
    return ''
  }
  const { origin } = new URL(document.referrer)
  return origin === window.location.origin ? '' : origin
}

// A null path pauses the tag, including GA's automatically collected events.
export function measurePage(measurementId: string, pathname: string | null) {
  const { gtag, location } = window
  window[`ga-disable-${measurementId}`] = !pathname
  if (!(pathname && gtag)) {
    previousPage = ''
    return
  }
  const page = `${location.origin}${pathname}`
  if (previousPage === page) {
    return
  }
  const fields = {
    page_location: page,
    page_referrer: previousPage || referringOrigin(),
    page_title: document.title,
  }
  gtag('set', fields)
  if (!initialized) {
    gtag('consent', 'default', {
      ad_personalization: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      analytics_storage: 'granted',
    })
    gtag('js', new Date())
    gtag('config', measurementId, {
      allow_ad_personalization_signals: false,
      allow_google_signals: false,
      cookie_domain: 'none',
      send_page_view: false,
    })
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
    document.head.appendChild(script)
    initialized = true
  }
  gtag('event', 'page_view', fields)
  previousPage = page
}
