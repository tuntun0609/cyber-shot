import { createFileRoute, Link } from '@tanstack/react-router'
import { CaseGallery } from '@/components/catalog/case-gallery'
import { ItemDetail } from '@/components/catalog/item-detail'
import { SimilarItems } from '@/components/catalog/similar-items'
import { SiteHeader } from '@/components/site/site-header'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { loadCatalogItem } from '@/lib/catalog/catalog.functions'
import { catalogItemHead } from '@/lib/catalog/item-head'
import { itemName } from '@/lib/catalog/translations'
import { CATEGORY_LABELS } from '@/lib/catalog/view'
import * as m from '@/paraglide/messages'

function loadDetail({ params }: { params: { category: string; id: string } }) {
  return loadCatalogItem({ data: params })
}

export const Route = createFileRoute('/$category/$id')({
  component: ItemPage,
  head: catalogItemHead,
  loader: loadDetail,
})

function ItemPage() {
  const item = Route.useLoaderData()

  return (
    <>
      <SiteHeader />
      <main className='mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10'>
        <Breadcrumb className='mb-6'>
          <BreadcrumbList className='flex-nowrap'>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link to='/' />}>
                {m.page_id_home()}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink
                render={
                  <Link to={item.category === 'pose' ? '/pose' : '/hair'} />
                }
              >
                {CATEGORY_LABELS[item.category]}
                {m.page_id_library()}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className='min-w-0'>
              <BreadcrumbPage className='truncate'>
                {itemName(item)}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className='grid gap-6 md:gap-8'>
          <ItemDetail item={item} key={item.id} />
          <CaseGallery cases={item.cases} name={itemName(item)} />
          <SimilarItems item={item} items={item.similar} />
        </div>
      </main>
    </>
  )
}
