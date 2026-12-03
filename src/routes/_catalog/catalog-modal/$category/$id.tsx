import {
  createFileRoute,
  Link,
  notFound,
  redirect,
} from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { ItemDetail } from '@/components/catalog/item-detail'
import { Modal } from '@/components/catalog/modal'
import { buttonVariants } from '@/components/ui/button'
import { canonicalLink } from '@/lib/canonical'

export const Route = createFileRoute('/_catalog/catalog-modal/$category/$id')({
  beforeLoad: ({ location, params }) => {
    if (!location.maskedLocation) {
      throw redirect({ params, statusCode: 301, to: '/$category/$id' })
    }
  },
  component: ItemModal,
  loader: async ({ params, parentMatchPromise }) => {
    const { loaderData } = await parentMatchPromise
    const item = loaderData?.find(
      (entry) =>
        entry.category === params.category && String(entry.id) === params.id
    )
    if (!item) {
      throw notFound()
    }
    return item
  },
  head: ({ loaderData: item }) => ({
    links: item ? [canonicalLink(item.category, item.id)] : [],
  }),
})

function ItemModal() {
  const item = Route.useLoaderData()
  return (
    <Modal title={item.name}>
      <ItemDetail item={item}>
        <Link
          className={buttonVariants({
            className: 'justify-self-start',
            size: 'lg',
            variant: 'outline',
          })}
          params={{ category: item.category, id: String(item.id) }}
          replace
          search={{}}
          to='/$category/$id'
        >
          查看完整详情
          <ArrowRightIcon aria-hidden='true' />
        </Link>
      </ItemDetail>
    </Modal>
  )
}
