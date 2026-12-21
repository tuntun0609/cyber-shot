import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { itemLinkOptions } from '@/lib/catalog/browse/item-link'
import type { CatalogSearch } from '@/lib/catalog/browse/search'
import type { BrowseCategory, BrowseItemView } from '@/lib/catalog/view'

const MODAL_PATH_PATTERN = /^\/catalog-modal\/[^/]+\/\d+\/?$/u

export function useModalNavigation(
  category: BrowseCategory,
  displayItems: BrowseItemView[],
  search: CatalogSearch
) {
  const navigate = useNavigate()
  const modalItemId = useRouterState({
    select: (state) => {
      const modalMatch = state.matches.find((match) =>
        match.routeId.includes('catalog-modal')
      )
      const params = modalMatch?.params as
        | { category?: string; id?: string }
        | undefined
      if (params?.category === category && params.id) {
        return Number(params.id)
      }
      if (!MODAL_PATH_PATTERN.test(state.location.pathname)) {
        return
      }
      const parts = state.location.pathname.split('/')
      return parts[2] === category ? Number(parts[3]) : undefined
    },
  })

  useEffect(() => {
    if (modalItemId === undefined) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
      ) {
        return
      }
      const { target } = event
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.closest('[role="dialog"] [role="dialog"]')))
      ) {
        return
      }
      const index = displayItems.findIndex((item) => item.id === modalItemId)
      const next = displayItems[index + (event.key === 'ArrowRight' ? 1 : -1)]
      if (!next) {
        return
      }
      event.preventDefault()
      navigate({
        ...itemLinkOptions(next, search),
        replace: true,
      })
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [displayItems, modalItemId, navigate, search])
  return modalItemId
}
