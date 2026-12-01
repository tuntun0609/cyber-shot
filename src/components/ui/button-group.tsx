import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function ButtonGroup({
  className,
  ...props
}: ComponentProps<'fieldset'>) {
  return (
    <fieldset
      className={cn(
        'flex w-fit min-w-0 items-stretch *:focus-visible:relative *:focus-visible:z-10 [&>[data-slot]:not(:last-child)]:rounded-r-none [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0 [&>input]:flex-1',
        className
      )}
      data-slot='button-group'
      {...props}
    />
  )
}
