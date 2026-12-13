import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import type { ReactNode } from 'react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { ItemImage } from '@/components/catalog/item-image'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { deleteItem } from '@/lib/admin/admin.functions'
import type { ItemView } from '@/lib/catalog/view'

type DeleteTarget = Pick<ItemView, 'category' | 'id' | 'name' | 'thumbSrc'>

function DeleteConfirmation({
  busy,
  item,
  onConfirm,
}: {
  busy: boolean
  item: DeleteTarget
  onConfirm: (item: DeleteTarget) => Promise<void>
}) {
  const confirm = useCallback(() => onConfirm(item), [item, onConfirm])
  return (
    <DialogContent
      className='max-h-[90svh] gap-5 overflow-y-auto overscroll-contain'
      showCloseButton={false}
    >
      <DialogHeader className='min-w-0 gap-4'>
        <DialogTitle>永久删除素材？</DialogTitle>
        <DialogDescription className='grid min-w-0 gap-4'>
          <span className='flex min-w-0 items-center gap-3'>
            <span className='bg-muted relative size-14 shrink-0 overflow-hidden rounded-xl'>
              <ItemImage
                alt=''
                aspectRatio={1}
                sizes='56px'
                src={item.thumbSrc}
              />
            </span>
            <span className='grid min-w-0 gap-0.5'>
              <span className='text-foreground font-medium wrap-anywhere'>
                {item.name}
              </span>
              <span className='text-xs tabular-nums'>#{item.id}</span>
            </span>
          </span>
          关联的成图案例、译名和喜欢记录也会删除，操作无法撤销。图床文件会保留。
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose disabled={busy} render={<Button variant='outline' />}>
          取消
        </DialogClose>
        <Button disabled={busy} onClick={confirm} variant='destructive'>
          {busy ? '删除中…' : '确认删除'}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

export function DeleteItemDialog({
  children,
  returnToList = false,
}: {
  children: ReactNode
  returnToList?: boolean
}) {
  const router = useRouter()
  const remove = useServerFn(deleteItem)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const changeOpen = useCallback(
    (next: boolean) => {
      if (!busy) {
        setOpen(next)
      }
    },
    [busy]
  )
  const confirm = useCallback(
    async ({ category, id }: DeleteTarget) => {
      setBusy(true)
      try {
        const deleted = await remove({ data: { category, id } })
        if (!deleted) {
          return
        }
        setOpen(false)
        toast.success('素材已删除')
        if (returnToList) {
          await router.navigate({
            params: { category },
            replace: true,
            search: {},
            to: '/admin/$category',
          })
        } else {
          await router.invalidate()
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : '删除失败')
      } finally {
        setBusy(false)
      }
    },
    [remove, returnToList, router]
  )

  return (
    <Dialog<DeleteTarget> onOpenChange={changeOpen} open={open}>
      {({ payload }) => (
        <>
          {children}
          {payload ? (
            <DeleteConfirmation
              busy={busy}
              item={payload}
              onConfirm={confirm}
            />
          ) : null}
        </>
      )}
    </Dialog>
  )
}
