const SITE_ORIGIN = 'https://cyber-shot.tuntun.site'

type PathSegment = string | number

export function canonicalUrl(...segments: PathSegment[]) {
  return `${SITE_ORIGIN}/${segments.map(encodeURIComponent).join('/')}`
}

export function canonicalLink(...segments: PathSegment[]) {
  return { href: canonicalUrl(...segments), rel: 'canonical' }
}
