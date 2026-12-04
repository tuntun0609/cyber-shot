import { ArchiveIcon, Trash2Icon } from 'lucide-react'
import type { SubmitEvent } from 'react'
import { useCallback, useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { PromptConfig } from '@/lib/prompt/build'
import type { PromptVersion } from '@/lib/prompt/versions'
import {
  deletePromptVersion,
  listPromptVersions,
  savePromptVersion,
} from '@/lib/prompt/versions'
import * as m from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'

const savedTime = () =>
  new Intl.DateTimeFormat(getLocale(), {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })

interface VersionAction {
  kind: 'restore' | 'delete'
  version: PromptVersion
}

function VersionRow({
  onAction,
  onCancel,
  onConfirm,
  pending,
  version,
}: {
  onAction: (action: VersionAction) => void
  onCancel: () => void
  onConfirm: () => void
  pending?: VersionAction['kind']
  version: PromptVersion
}) {
  const confirmId = useId()
  const restore = useCallback(
    () => onAction({ kind: 'restore', version }),
    [onAction, version]
  )
  const remove = useCallback(
    () => onAction({ kind: 'delete', version }),
    [onAction, version]
  )
  return (
    <li className='py-2'>
      <div className='flex items-center gap-1.5'>
        <div className='min-w-0 flex-1'>
          <p className='truncate text-sm font-medium' title={version.name}>
            {version.name}
          </p>
          <time
            className='text-muted-foreground text-xs tabular-nums'
            dateTime={version.createdAt}
          >
            {savedTime().format(new Date(version.createdAt))}
          </time>
        </div>
        <Button
          aria-controls={pending === 'restore' ? confirmId : undefined}
          aria-expanded={pending === 'restore'}
          aria-label={m.prompt_versions_restore({ v0: String(version.name) })}
          onClick={pending === 'restore' ? onCancel : restore}
          size='sm'
          variant='outline'
        >
          {m.prompt_versions_restore_270()}
        </Button>
        <Button
          aria-controls={pending === 'delete' ? confirmId : undefined}
          aria-expanded={pending === 'delete'}
          aria-label={m.prompt_versions_delete({ v0: String(version.name) })}
          onClick={pending === 'delete' ? onCancel : remove}
          size='icon-sm'
          title={m.prompt_versions_delete_version()}
          variant='ghost'
        >
          <Trash2Icon />
        </Button>
      </div>
      {pending ? (
        <div
          className='bg-muted mt-1.5 flex flex-wrap items-center gap-1 rounded-xl p-2'
          id={confirmId}
        >
          <span
            className='text-muted-foreground mr-auto text-xs'
            id={`${confirmId}-hint`}
          >
            {pending === 'restore'
              ? m.prompt_versions_this_replaces_your_current_draft()
              : m.prompt_versions_deletion_cannot_be_undone()}
          </span>
          <Button onClick={onCancel} size='xs' variant='ghost'>
            {m.prompt_json_import_cancel()}
          </Button>
          <Button
            aria-describedby={`${confirmId}-hint`}
            onClick={onConfirm}
            size='xs'
            variant={pending === 'delete' ? 'destructive' : 'default'}
          >
            {pending === 'restore'
              ? m.prompt_versions_confirm_restore()
              : m.prompt_versions_confirm_deletion()}
          </Button>
        </div>
      ) : null}
    </li>
  )
}

export function PromptVersions({
  config,
  disabled,
  onRestore,
}: {
  config: PromptConfig
  disabled: boolean
  onRestore: (config: unknown) => void
}) {
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const [versions, setVersions] = useState<PromptVersion[] | null>(null)
  const [action, setAction] = useState<VersionAction | null>(null)

  const changeOpen = useCallback((next: boolean) => {
    if (next) {
      setAction(null)
      try {
        setVersions(listPromptVersions(localStorage))
      } catch {
        setVersions(null)
      }
    }
    setOpen(next)
  }, [])

  const save = useCallback(
    (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault()
      const form = event.currentTarget
      const name = new FormData(form).get('name')
      try {
        const version = savePromptVersion(
          localStorage,
          String(name ?? ''),
          config
        )
        setVersions((prev) => [version, ...(prev ?? [])])
        form.reset()
        toast.success(m.prompt_versions_saved({ v0: String(version.name) }))
      } catch {
        toast.error(
          m.prompt_versions_could_not_save_check_browser_storage_permi()
        )
      }
    },
    [config]
  )

  const cancel = useCallback(() => setAction(null), [])
  const confirm = useCallback(() => {
    if (!action) {
      return
    }
    const { version } = action
    if (action.kind === 'restore') {
      onRestore(version.config)
      setOpen(false)
      toast.success(m.prompt_versions_restored({ v0: String(version.name) }))
      return
    }
    try {
      deletePromptVersion(localStorage, version.id)
      setVersions(
        (prev) => prev?.filter((entry) => entry.id !== version.id) ?? null
      )
      setAction(null)
      toast.success(m.prompt_versions_deleted({ v0: String(version.name) }))
    } catch {
      toast.error(
        m.prompt_versions_could_not_delete_check_browser_storage_per()
      )
    }
  }, [action, onRestore])

  return (
    <Popover onOpenChange={changeOpen} open={open}>
      <PopoverTrigger disabled={disabled} render={<Button variant='outline' />}>
        <ArchiveIcon />
        {m.prompt_versions_saved_versions()}
      </PopoverTrigger>
      <PopoverContent
        align='end'
        aria-labelledby={titleId}
        className='max-h-[min(26rem,var(--available-height))] w-88 max-w-(--available-width) origin-(--transform-origin) space-y-3 overflow-y-auto overscroll-contain'
      >
        <div className='space-y-1'>
          <h2 className='text-sm font-semibold' id={titleId}>
            {m.prompt_versions_saved_versions()}
          </h2>
          <p className='text-muted-foreground text-xs'>
            {m.prompt_versions_versions_stay_in_this_browser_and_cannot_b()}
          </p>
        </div>
        <form className='flex items-center gap-2' onSubmit={save}>
          <Input
            aria-label={m.prompt_versions_version_name_optional()}
            autoComplete='off'
            className='flex-1'
            maxLength={80}
            name='name'
            placeholder={m.prompt_versions_version_name_optional()}
          />
          <Button disabled={versions === null} type='submit'>
            {m.prompt_versions_save_current_version()}
          </Button>
        </form>
        <div className='border-t pt-2'>
          <h3 className='text-muted-foreground text-xs font-medium'>
            {m.prompt_versions_stored_versions()}
            {versions ? ` · ${versions.length}` : ''}
          </h3>
          {versions?.length ? (
            <ul className='divide-y'>
              {versions.map((version) => (
                <VersionRow
                  key={version.id}
                  onAction={setAction}
                  onCancel={cancel}
                  onConfirm={confirm}
                  pending={
                    action?.version.id === version.id ? action.kind : undefined
                  }
                  version={version}
                />
              ))}
            </ul>
          ) : (
            <p className='text-muted-foreground pt-2 text-sm'>
              {versions
                ? m.prompt_versions_no_versions_yet_save_your_current_setup_to()
                : m.prompt_versions_could_not_read_versions_check_that_local_s()}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
