import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { CaseManager } from '@/components/admin/case-manager'
import { ItemForm } from '@/components/admin/item-form'
import { AdminPageHeader } from '@/components/admin/page-header'
import { TranslationFields } from '@/components/admin/translation-fields'
import { buttonVariants } from '@/components/ui/button'
import { loadAdminItem, loadAdminItems } from '@/lib/admin/admin.functions'
import { CATEGORY_LABELS, isBrowseCategory } from '@/lib/catalog/view'

export const Route = createFileRoute('/admin/$category/$id')({
  component: EditItemPage,
  loader: async ({ params }) => {
    const id = Number(params.id)
    const [item, items] = await Promise.all([
      loadAdminItem({ data: id }),
      loadAdminItems(),
    ])
    if (item.category !== params.category) {
      throw notFound()
    }
    return {
      item,
      tagSuggestions: [...new Set(items.flatMap((entry) => entry.tags))],
    }
  },
})

function EditItemPage() {
  const { item, tagSuggestions } = Route.useLoaderData()
  return (
    <div className='grid gap-6'>
      <AdminPageHeader
        actions={
          isBrowseCategory(item.category) && (
            <Link
              className={buttonVariants({ variant: 'outline' })}
              params={{ category: item.category, id: String(item.id) }}
              to='/$category/$id'
            >
              调转详情页
              <ArrowRightIcon aria-hidden='true' data-icon='inline-end' />
            </Link>
          )
        }
        backTo={{
          category: item.category,
          label: `返回${CATEGORY_LABELS[item.category]}列表`,
        }}
        description={
          <>
            <span className='tabular-nums'>#{item.id}</span> · {item.name}
          </>
        }
        title='编辑素材'
      />
      <ItemForm
        category={item.category}
        initial={item}
        key={`${item.id}-${item.name}`}
        tagSuggestions={tagSuggestions}
      >
        <TranslationFields
          id={item.id}
          kind='item'
          zh={item.name}
          {...item.names}
        />
        {isBrowseCategory(item.category) && (
          <CaseManager
            cases={item.cases}
            imageBaseUrl={item.imageBaseUrl}
            itemId={item.id}
          />
        )}
      </ItemForm>
    </div>
  )
}
