import { useSyncExternalStore } from 'react'
import { getLocale } from '@/paraglide/runtime'

export const LOCALE_EVENT = 'cyber-shot:locale'
function subscribe(notify: () => void) {
  window.addEventListener(LOCALE_EVENT, notify)
  window.addEventListener('popstate', notify)
  return () => {
    window.removeEventListener(LOCALE_EVENT, notify)
    window.removeEventListener('popstate', notify)
  }
}
export function useLocale() {
  return useSyncExternalStore(subscribe, getLocale, getLocale)
}
