import type { ChangeEvent } from 'react'
import { useCallback, useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { casePrioritySchema } from '@/lib/admin/cases/case-schema'

export function useCasePriority(initialValue = 0) {
  const [text, setText] = useState(String(initialValue))
  const parsed = casePrioritySchema.safeParse(text === '' ? null : Number(text))
  const onChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setText(event.currentTarget.value),
    []
  )
  return { onChange, text, value: parsed.success ? parsed.data : undefined }
}

export function CasePriorityField({
  onChange,
  text,
  value,
}: ReturnType<typeof useCasePriority>) {
  const id = useId()
  const invalid = value === undefined
  return (
    <div className='grid gap-1.5'>
      <div className='flex items-center justify-between gap-3'>
        <Label htmlFor={id}>精选优先级</Label>
        <Input
          aria-describedby={`${id}-hint`}
          aria-invalid={invalid}
          className='w-28 tabular-nums'
          id={id}
          inputMode='numeric'
          max={Number.MAX_SAFE_INTEGER}
          min={0}
          onChange={onChange}
          required
          step={1}
          type='number'
          value={text}
        />
      </div>
      <p
        aria-live='polite'
        className={
          invalid ? 'text-destructive text-xs' : 'text-muted-foreground text-xs'
        }
        id={`${id}-hint`}
      >
        {invalid
          ? '请输入有效的非负整数。'
          : '0 为普通案例；正数为精选，数值越大越靠前。'}
      </p>
    </div>
  )
}
