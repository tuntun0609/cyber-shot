import { absoluteUrl, canonicalUrl } from './canonical'

export const SITE_NAME = 'PortraitBase'

export const WEBSITE_SCRIPT = {
  type: 'application/ld+json',
  children: JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: canonicalUrl(),
  }),
}

const IMAGE_MIME_TYPES: Record<string, string> = {
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export interface ShareImage {
  alt?: string
  height?: number
  src: string
  type?: string
  width?: number
}

function inferImageType(url: string) {
  const { pathname } = new URL(url)
  const dot = pathname.lastIndexOf('.')
  if (dot < 0) {
    return
  }
  return IMAGE_MIME_TYPES[pathname.slice(dot + 1).toLowerCase()]
}

export function pageTitle(label: string) {
  return `${label} · ${SITE_NAME}`
}

export function shareImageMeta(image: ShareImage) {
  const url = absoluteUrl(image.src)
  const type = image.type ?? inferImageType(url)
  return [
    { content: url, property: 'og:image' },
    ...(type ? [{ content: type, property: 'og:image:type' }] : []),
    ...(image.width
      ? [{ content: String(image.width), property: 'og:image:width' }]
      : []),
    ...(image.height
      ? [{ content: String(image.height), property: 'og:image:height' }]
      : []),
    ...(image.alt ? [{ content: image.alt, property: 'og:image:alt' }] : []),
    { content: 'summary_large_image', name: 'twitter:card' },
    { content: url, name: 'twitter:image' },
    ...(image.alt ? [{ content: image.alt, name: 'twitter:image:alt' }] : []),
  ]
}

export function pageMeta(
  label: string,
  description: string,
  image?: ShareImage
) {
  const title = pageTitle(label)
  return [
    { title },
    { content: description, name: 'description' },
    { content: title, property: 'og:title' },
    { content: description, property: 'og:description' },
    { content: title, name: 'twitter:title' },
    { content: description, name: 'twitter:description' },
    ...(image ? shareImageMeta(image) : []),
  ]
}
