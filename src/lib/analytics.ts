import { SITE_DOMAIN } from './canonical'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    umami?: {
      track: (build: (defaults: object) => object) => unknown
    }
    [key: `ga-disable-${string}`]: boolean
  }
}

interface PageView {
  page_location: string
  page_referrer: string
  page_title: string
}

const UMAMI_SCRIPT = 'https://cloud.umami.is/script.js'
let googleInitialized = false
let measuredPage: PageView | null = null

export type PromptCopySource =
  | 'blog'
  | 'catalog_card'
  | 'catalog_detail'
  | 'case_gallery'
  | 'prompt_tool'
  | 'lens_tool'

export type CopyPosition = 'image' | 'prompt' | 'bilingual'

interface Recommendation {
  position: number
  source_id: number
  target_id: number
}

type Action =
  | ['similar_hair_impression' | 'similar_hair_click', Recommendation]
  | [
      'copy_prompt' | 'copy_prompt_failed',
      { copy_source: PromptCopySource; copy_position?: CopyPosition },
    ]
  | [
      'prompt_view' | 'copy_button_view',
      { copy_source: 'catalog_card' | 'catalog_detail' },
    ]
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
    switch (name) {
      case 'similar_hair_impression':
        sendImpression(page, { name, data: params }, String(params.target_id))
        return
      case 'prompt_view':
      case 'copy_button_view':
        sendImpression(page, { name, data: params }, params.copy_source)
        return
      case 'similar_hair_click':
      case 'copy_prompt_failed':
        sendUmami(page, { name, data: params })
        return
      default:
        break
    }
    if (name === 'copy_prompt' || name === 'reference_download_click') {
      sendUmami(page, { name, data: params })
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

interface UmamiEvent {
  data: object
  name: string
}

const seenImpressions = new Set<string>()

function sendImpression(page: PageView, event: UmamiEvent, target: string) {
  const key = `${event.name}:${target}`
  if (!seenImpressions.has(key)) {
    seenImpressions.add(key)
    sendUmami(page, event)
  }
}

const pendingEvents: UmamiEvent[] = []

async function sendUmami(page: PageView, event?: UmamiEvent) {
  if (!window.umami) {
    if (event && pendingEvents.length < 32) {
      pendingEvents.push(event)
    }
    return
  }
  try {
    await window.umami.track((defaults) => ({
      ...defaults,
      url: page.page_location,
      referrer: page.page_referrer,
      title: page.page_title,
      ...event,
    }))
  } catch {
    // A blocked tracker must not interfere with the action or GA.
  }
}

function sendUmamiPage() {
  if (!(measuredPage && window.umami)) {
    return
  }
  sendUmami(measuredPage)
  for (const event of pendingEvents.splice(0)) {
    sendUmami(measuredPage, event)
  }
}

function measureUmamiPage() {
  if (window.umami) {
    sendUmamiPage()
    return
  }
  if (document.querySelector(`script[src="${UMAMI_SCRIPT}"]`)) {
    return
  }
  const script = document.createElement('script')
  script.defer = true
  script.src = UMAMI_SCRIPT
  script.dataset.websiteId = '4a08ecd8-c571-49c3-9aae-c0b328a1562b'
  script.dataset.domains = SITE_DOMAIN
  // Use the same consent, public routes and sanitized URLs as GA.
  script.dataset.autoTrack = 'false'
  script.onload = sendUmamiPage
  document.head.appendChild(script)
}

// A null path pauses both trackers, including GA's automatically collected events.
export function measurePage(
  measurementId: string | null,
  pathname: string | null
) {
  const { gtag, location } = window
  if (measurementId) {
    window[`ga-disable-${measurementId}`] = !pathname
  }
  const page = pathname && `${location.origin}${pathname}`
  if (page && measuredPage?.page_location === page) {
    return
  }
  seenImpressions.clear()
  pendingEvents.length = 0
  if (!page) {
    measuredPage = null
    return
  }
  const fields = {
    page_location: page,
    page_referrer: measuredPage?.page_location ?? referringOrigin(),
    page_title: document.title,
  }
  measuredPage = fields
  measureUmamiPage()
  if (!(measurementId && gtag)) {
    return
  }
  gtag('set', fields)
  if (!googleInitialized) {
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
    googleInitialized = true
  }
  gtag('event', 'page_view', fields)
}
