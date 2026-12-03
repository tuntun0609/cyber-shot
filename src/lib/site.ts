export const SITE_NAME = 'Cyber Shot'

export function pageTitle(label: string) {
  return `${label} · ${SITE_NAME}`
}

export function pageMeta(label: string, description: string) {
  const title = pageTitle(label)
  return [
    { title },
    { content: description, name: 'description' },
    { content: title, property: 'og:title' },
    { content: description, property: 'og:description' },
  ]
}
