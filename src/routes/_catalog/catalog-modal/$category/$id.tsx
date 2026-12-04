import {
  createFileRoute,
  Link,
  notFound,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { useCallback, useRef } from 'react'
import { ItemDetail } from '@/components/catalog/item-detail'
import { Modal } from '@/components/catalog/modal'
import { buttonVariants } from '@/components/ui/button'
import { catalogItemHead } from '@/lib/catalog/item-head'
import { itemName } from '@/lib/catalog/translations'
import { useLocale } from '@/lib/i18n/use-locale'
import * as m from '@/paraglide/messages'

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
  head: catalogItemHead,
})

function ItemModal() {
  const locale = useLocale()
  const openedIn = useRef(locale)
  const router = useRouter()
  const item = Route.useLoaderData()
  const search = Route.useSearch()
  // After a language switch, Back still points at the list in its old language.
  const closeToList = useCallback(
    () =>
      router.navigate({
        to: item.category === 'pose' ? '/pose' : '/hair',
        search,
        replace: true,
        resetScroll: false,
      }),
    [item.category, router, search]
  )
  return (
    <Modal
      onDismiss={openedIn.current === locale ? undefined : closeToList}
      title={itemName(item)}
    >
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
          {m.page_id_view_full_details()}
          <ArrowRightIcon aria-hidden='true' />
        </Link>
      </ItemDetail>
    </Modal>
  )
}
