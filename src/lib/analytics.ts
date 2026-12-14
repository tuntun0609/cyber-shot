declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    [key: `ga-disable-${string}`]: boolean
  }
}

let initialized = false
let measuredPage: { page_location: string } | null = null

export type PromptCopySource =
  | 'catalog_card'
  | 'catalog_detail'
  | 'case_gallery'
  | 'prompt_tool'
  | 'lens_tool'

type Action =
  | ['copy_prompt', { copy_source: PromptCopySource }]
  | ['copy_reference_image']
  | ['reference_download_click', { image_kind: 'photo' | 'skeleton' }]
  | ['color_analysis_complete']
  | ['export_color_report', { report_format: 'png' | 'json' }]

// Bind async work to the measured page where it started, not the next SPA page.
export function getActionTracker() {
  const page = measuredPage
  return (...[name, params]: Action) => {
    if (
      !page ||
      page !== measuredPage ||
      typeof window === 'undefined' ||
      page.page_location !==
        `${window.location.origin}${window.location.pathname}`
    ) {
      return
    }
    try {
      window.gtag?.('event', name, {
        ...params,
        page_location: page.page_location,
      })
    } catch {
      // Analytics must not turn a successful copy or export into a UI error.
    }
  }
}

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
    measuredPage = null
    return
  }
  const page = `${location.origin}${pathname}`
  if (measuredPage?.page_location === page) {
    return
  }
  const fields = {
    page_location: page,
    page_referrer: measuredPage?.page_location ?? referringOrigin(),
    page_title: document.title,
  }
  gtag('set', fields)
  if (!initialized) {
    // The Google tag can initialize before our per-destination config runs.
    gtag('set', 'send_page_view', false)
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
  measuredPage = fields
}
