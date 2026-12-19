import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import {
  CatalogBrowser,
  CatalogBrowserFallback,
} from '@/components/catalog/catalog-browser'
import { validateCatalogSearch } from '@/lib/catalog/browse/search'
import { loadCatalog } from '@/lib/catalog/catalog.functions'
import type { BrowseCategory } from '@/lib/catalog/view'

// 列表页和弹窗路由共用本布局，类别由路径决定（弹窗路由的真实路径带 catalog-modal 前缀）
const POSE_PATH = /^\/(?:catalog-modal\/)?pose(?:\/|$)/u

export const Route = createFileRoute('/_catalog')({
  // 占位和列表共用 CatalogBrowser 模块，随素材路由一起加载。
  codeSplitGroupings: [['component', 'pendingComponent']],
  component: CatalogLayout,
  loader: () => loadCatalog(),
  pendingComponent: CatalogPending,
  staleTime: 5 * 60_000,
  validateSearch: validateCatalogSearch,
})

function useCatalogCategory(): BrowseCategory {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  return POSE_PATH.test(pathname) ? 'pose' : 'hair'
}

function CatalogPending() {
  const category = useCatalogCategory()
  return <CatalogBrowserFallback category={category} />
}

function CatalogLayout() {
  const category = useCatalogCategory()
  return (
    <>
      <CatalogBrowser category={category} items={Route.useLoaderData()} />
      <Outlet />
    </>
  )
}
