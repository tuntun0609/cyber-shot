import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { PencilIcon, PlusIcon } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useCallback, useId, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  deleteCatalogCase,
  saveCatalogCase,
} from '@/lib/admin/cases/case.functions'
import { CASE_PROMPT_LIMIT } from '@/lib/admin/cases/case-schema'
import type { AdminCaseView } from '@/lib/catalog/view'
import { CASE_STATUS_LABELS } from '@/lib/catalog/view'
import { CaseCreateForm } from './case-create-form'
import { CasePriorityField, useCasePriority } from './case-priority-field'

interface CaseActionProps {
  entry?: AdminCaseView
  imageBaseUrl?: string
  itemId: number
}

function EditCaseForm({
  entry,
  itemId,
  busy,
  setBusy,
  onDone,
}: {
  entry: AdminCaseView
  itemId: number
  busy: boolean
  setBusy: (value: boolean) => void
  onDone: () => Promise<void>
}) {
  const save = useServerFn(saveCatalogCase)
  const remove = useServerFn(deleteCatalogCase)
  const promptId = useId()
  const [prompt, setPrompt] = useState(entry.prompt ?? '')
  const priority = useCasePriority(entry.featuredPriority)
  const featuredPriority = priority.value
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const askRemoval = useCallback(() => setConfirmRemoval(true), [])
  const cancelRemoval = useCallback(() => setConfirmRemoval(false), [])
  const changePrompt = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setPrompt(event.target.value),
    []
  )

  const submit = useCallback(async () => {
    if (!confirmRemoval && featuredPriority === undefined) {
      return
    }
    setBusy(true)
    try {
      if (confirmRemoval) {
        await remove({ data: { id: entry.id, itemId } })
        toast.success('案例已删除')
      } else {
        await save({
          data: {
            featuredPriority,
            itemId,
            prompt,
            id: entry.id,
            mode: 'edit',
          },
        })
        toast.success('成图案例已保存')
      }
      await onDone()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }, [
    confirmRemoval,
    entry,
    featuredPriority,
    itemId,
    onDone,
    prompt,
    remove,
    save,
    setBusy,
  ])

  if (confirmRemoval) {
    return (
      <div className='grid gap-4'>
        <p>删除此案例及其提示词？图床原图会保留。</p>
        <div className='flex justify-end gap-2'>
          <Button disabled={busy} onClick={cancelRemoval} variant='outline'>
            取消
          </Button>
          <Button disabled={busy} onClick={submit} variant='destructive'>
            确认删除
          </Button>
        </div>
      </div>
    )
  }
  return (
    <fieldset className='grid min-w-0 gap-5' disabled={busy}>
      <img
        alt='当前案例成图'
        className='bg-muted h-40 w-full rounded-xl object-contain'
        height={160}
        src={entry.imageSrc}
        width={320}
      />
      <div className='grid gap-2'>
        <Label htmlFor={promptId}>完整生成提示词（选填）</Label>
        <Textarea
          id={promptId}
          maxLength={CASE_PROMPT_LIMIT}
          onChange={changePrompt}
          placeholder='仅填写生成这张图时实际使用的提示词'
          value={prompt}
        />
      </div>
      <CasePriorityField {...priority} />
      <div className='flex flex-wrap justify-end gap-2'>
        <Button
          className='mr-auto'
          disabled={busy}
          onClick={askRemoval}
          variant='outline'
        >
          删除案例
        </Button>
        <Button
          disabled={busy || featuredPriority === undefined}
          onClick={submit}
        >
          保存案例
        </Button>
      </div>
    </fieldset>
  )
}

function CaseAction({ entry, imageBaseUrl, itemId }: CaseActionProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const toggle = useCallback(
    (next: boolean) => {
      if (!busy) {
        setOpen(next)
      }
    },
    [busy]
  )
  const finish = useCallback(async () => {
    setOpen(false)
    await router.invalidate()
  }, [router])
  const ActionIcon = entry ? PencilIcon : PlusIcon
  return (
    <Dialog onOpenChange={toggle} open={open}>
      <DialogTrigger
        render={<Button size='sm' variant={entry ? 'secondary' : 'default'} />}
      >
        <ActionIcon aria-hidden='true' data-icon='inline-start' />
        {entry ? '编辑案例' : '添加案例'}
      </DialogTrigger>
      <DialogContent
        className={
          entry
            ? 'max-h-[90svh] overflow-y-auto overscroll-contain sm:max-w-xl'
            : 'max-h-[90svh] gap-0 overflow-y-auto overscroll-contain p-0 sm:max-w-[min(46rem,calc(100%-2rem))]'
        }
      >
        <div className={entry ? 'grid gap-2 pr-7' : 'px-5 pt-5 pr-14'}>
          <DialogTitle>{entry ? '编辑成图案例' : '添加成图案例'}</DialogTitle>
          <DialogDescription className={entry ? undefined : 'sr-only'}>
            {entry
              ? '修改仅对当前素材的案例生效，不会更改作者。'
              : '选择案例原图，核对图片与提示词后发布。'}
          </DialogDescription>
        </div>
        {entry ? (
          <EditCaseForm
            busy={busy}
            entry={entry}
            itemId={itemId}
            onDone={finish}
            setBusy={setBusy}
          />
        ) : (
          <CaseCreateForm
            busy={busy}
            imageBaseUrl={imageBaseUrl}
            itemId={itemId}
            onBusyChange={setBusy}
            onDone={finish}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export function CaseManager({
  cases,
  imageBaseUrl,
  itemId,
}: {
  cases: AdminCaseView[]
  imageBaseUrl?: string
  itemId: number
}) {
  return (
    <Card className='scroll-mt-16 md:scroll-mt-6' id='cases'>
      <CardHeader>
        <CardTitle>成图案例</CardTitle>
        <CardDescription>
          按精选优先级从高到低排列。案例单独保存，已通过的案例会展示在素材详情底部。
        </CardDescription>
        <CardAction>
          <CaseAction imageBaseUrl={imageBaseUrl} itemId={itemId} />
        </CardAction>
      </CardHeader>
      <CardContent>
        {cases.length ? (
          <ul className='divide-y'>
            {cases.map((entry) => (
              <li className='flex items-center gap-3 py-2' key={entry.id}>
                <img
                  alt='案例缩略图'
                  className='bg-muted size-16 rounded-xl object-contain'
                  height={64}
                  loading='lazy'
                  src={entry.imageSrc}
                  width={64}
                />
                <div className='min-w-0 flex-1'>
                  <p className='flex flex-wrap items-center gap-2 font-medium'>
                    <span>
                      案例 #{entry.id} ·{' '}
                      {entry.prompt ? '含完整提示词' : '仅图片'}
                    </span>
                    <Badge variant='secondary'>
                      {CASE_STATUS_LABELS[entry.status]}
                    </Badge>
                    <Badge
                      className='tabular-nums'
                      variant={entry.isFeatured ? 'default' : 'outline'}
                    >
                      {entry.isFeatured ? '精选' : '普通'} · 优先级{' '}
                      {entry.featuredPriority}
                    </Badge>
                  </p>
                  <p className='text-muted-foreground text-xs break-all'>
                    作者 ID：{entry.authorId ?? '未记录'}
                  </p>
                </div>
                <CaseAction entry={entry} itemId={itemId} />
              </li>
            ))}
          </ul>
        ) : (
          <p className='text-muted-foreground'>
            这个素材还没有成图案例，前台不会显示此区块。
          </p>
        )}
      </CardContent>
    </Card>
  )
}
