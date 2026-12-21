import { getActionTracker } from '@/lib/analytics'

// One observer per panel, even for large grids. Count each source once per page.
export function observePromptViews(
  root: HTMLElement | null,
  source: 'catalog_card' | 'catalog_detail'
) {
  if (!root || typeof IntersectionObserver === 'undefined') {
    return
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.5) {
          continue
        }
        const name = entry.target.hasAttribute('data-prompt-text')
          ? 'prompt_view'
          : 'copy_button_view'
        getActionTracker()(name, { copy_source: source })
      }
    },
    { threshold: 0.5 }
  )
  for (const target of root.querySelectorAll(
    `[data-copy-source="${source}"], [data-prompt-text]`
  )) {
    observer.observe(target)
  }
  return () => observer.disconnect()
}
