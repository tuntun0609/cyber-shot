import { getLocale } from '@/paraglide/runtime'
import { localizedPath } from '../i18n/routing'
import type { CatalogSearch } from './search'
import { validateCatalogSearch } from './search'
import type { ItemView } from './view'

const STORAGE_KEY = 'cyber-shot:like-intent'

export function beginLikeIntent(
  item: Pick<ItemView, 'category' | 'id'>,
  previewSearch: CatalogSearch | null
) {
  const hash = `like-${crypto.randomUUID()}`
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ hash, id: item.id, previewSearch })
  )
  return `${localizedPath(`/${item.category}/${item.id}`, getLocale())}#${hash}`
}

// 回跳标记必须与当前标签页中的点击匹配，分享链接或取消登录都不会点赞。
export function readLikeIntent(hash: string, id: number) {
  if (!hash.startsWith('like-')) {
    return null
  }
  try {
    const entry = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')
    if (entry?.hash === hash && entry.id === id) {
      return {
        previewSearch: entry.previewSearch
          ? validateCatalogSearch(entry.previewSearch)
          : null,
      }
    }
  } catch {
    return null
  }
  return null
}

export function clearLikeIntent() {
  sessionStorage.removeItem(STORAGE_KEY)
}
