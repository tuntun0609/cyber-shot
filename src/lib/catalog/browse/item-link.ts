import type { RegisteredRouter } from '@tanstack/react-router'
import { linkOptions } from '@tanstack/react-router'
import type { ItemView } from '@/lib/catalog/view'
import type { CatalogSearch } from './search'

export function itemLinkOptions(
  item: Pick<ItemView, 'category' | 'id'>,
  search: CatalogSearch
) {
  const params = { category: item.category, id: String(item.id) }
  return linkOptions({
    mask: { params, search: {}, to: '/$category/$id', unmaskOnReload: true },
    params,
    resetScroll: false,
    search,
    to: '/catalog-modal/$category/$id',
  })
}

export async function restoreLikedItem(
  router: RegisteredRouter,
  item: Pick<ItemView, 'category' | 'id'>,
  previewSearch: CatalogSearch | null
) {
  if (previewSearch) {
    // OAuth 回跳可能创建新的文档；先还原列表，关闭预览时才能回到原筛选。
    await router.navigate({
      to: item.category === 'pose' ? '/pose' : '/hair',
      search: previewSearch,
      replace: true,
      resetScroll: false,
    })
    return router.navigate(itemLinkOptions(item, previewSearch))
  }
  return router.navigate({
    to: '/$category/$id',
    params: { category: item.category, id: String(item.id) },
    replace: true,
    resetScroll: false,
  })
}
