import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ArrowRightIcon, Trash2Icon } from 'lucide-react'
import { CaseManager } from '@/components/admin/cases/case-manager'
import { DeleteItemDialog } from '@/components/admin/delete-item-dialog'
import { ItemForm } from '@/components/admin/item-form'
import { AdminPageHeader } from '@/components/admin/page-header'
import { Button, buttonVariants } from '@/components/ui/button'
import { DialogTrigger } from '@/components/ui/dialog'
import { loadAdminItem } from '@/lib/admin/admin.functions'
import { loadTags } from '@/lib/admin/translations.functions'
import { CATEGORY_LABELS, isBrowseCategory } from '@/lib/catalog/view'

export const Route = createFileRoute('/admin/$category/$id')({
  component: EditItemPage,
  loader: async ({ params }) => {
    const id = Number(params.id)
    const [item, tagSuggestions] = await Promise.all([
      loadAdminItem({ data: id }),
      loadTags(),
    ])
    if (item.category !== params.category) {
      throw notFound()
    }
    return { item, tagSuggestions }
  },
})

function EditItemPage() {
  const { item, tagSuggestions } = Route.useLoaderData()
  return (
    <div className='grid gap-6'>
      <AdminPageHeader
        actions={
          <>
            {isBrowseCategory(item.category) && (
              <Link
                className={buttonVariants({ variant: 'outline' })}
                params={{ category: item.category, id: String(item.id) }}
                to='/$category/$id'
              >
                查看详情页
                <ArrowRightIcon aria-hidden='true' data-icon='inline-end' />
              </Link>
            )}
            <DeleteItemDialog returnToList>
              <DialogTrigger
                payload={item}
                render={<Button variant='destructive' />}
              >
                <Trash2Icon aria-hidden='true' data-icon='inline-start' />
                删除素材
              </DialogTrigger>
            </DeleteItemDialog>
          </>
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
        key={item.id}
        tagSuggestions={tagSuggestions}
      >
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
