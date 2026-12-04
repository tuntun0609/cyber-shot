import { useRouter } from '@tanstack/react-router'
import type { SubmitEvent } from 'react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { saveTranslations } from '@/lib/admin/translations.functions'
import type { Translations } from '@/lib/catalog/translations'

export function TranslationFields({
  id,
  kind,
  zh,
  en = '',
  ja = '',
}: Translations & { id: number; kind: 'item' | 'tag'; zh: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const submit = useCallback(
    async (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      setBusy(true)
      try {
        await saveTranslations({
          data: {
            id,
            kind,
            ja: String(fields.get('ja') ?? ''),
            en: String(fields.get('en') ?? ''),
          },
        })
        await router.invalidate()
        toast.success('译名已保存')
      } catch {
        toast.error('译名保存失败')
      } finally {
        setBusy(false)
      }
    },
    [id, kind, router]
  )
  return (
    <form
      className='grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end'
      onSubmit={submit}
    >
      <strong className='sm:col-span-3'>
        {zh} <small className='text-muted-foreground'>#{id}</small>
      </strong>
      <label>
        日文译名
        <Input defaultValue={ja} maxLength={160} name='ja' />
      </label>
      <label>
        英文译名
        <Input defaultValue={en} maxLength={160} name='en' />
      </label>
      <Button disabled={busy} type='submit'>
        保存译名
      </Button>
    </form>
  )
}
