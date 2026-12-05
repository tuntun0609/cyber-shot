import type { LucideIcon } from 'lucide-react'
import { ChevronDownIcon } from 'lucide-react'
import type { ChangeEvent, ReactNode } from 'react'
import { useCallback } from 'react'

export function PreferenceSelect<Value extends string>({
  children,
  icon: Icon,
  label,
  onValueChange,
  value,
}: {
  children: ReactNode
  icon: LucideIcon
  label: string
  onValueChange: (value: Value) => void
  value: Value
}) {
  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      onValueChange(event.currentTarget.value as Value),
    [onValueChange]
  )
  return (
    <label className='flex min-w-0 flex-col gap-1.5'>
      <span className='text-muted-foreground text-xs font-medium'>{label}</span>
      <span className='relative'>
        <Icon
          aria-hidden
          className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2'
        />
        <select
          className='bg-secondary h-11 w-full appearance-none rounded-full pr-6 pl-9 text-sm font-medium'
          onChange={change}
          value={value}
        >
          {children}
        </select>
        <ChevronDownIcon
          aria-hidden
          className='pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2'
        />
      </span>
    </label>
  )
}
