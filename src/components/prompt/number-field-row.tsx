import { MinusIcon, PlusIcon } from 'lucide-react'
import type { ChangeEvent, KeyboardEvent, MouseEvent } from 'react'
import { useCallback, useId } from 'react'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { NumberField } from '@/lib/prompt/fields'
import { readFieldNumber } from '@/lib/prompt/fields'

function decimalPlaces(n: number) {
  const [base, exponent = '0'] = String(n).split('e')
  return Math.max(0, (base.split('.')[1]?.length ?? 0) - Number(exponent))
}

export function NumberFieldRow({
  field,
  onChange,
  value,
}: {
  field: NumberField
  onChange: (values: string[]) => void
  value: string
}) {
  const id = useId()
  const current = readFieldNumber(field, value)
  const invalid = value !== '' && current === undefined
  const canDecrease = current !== undefined && current > field.min
  const updateValue = useCallback(
    (text: string) => onChange(text ? [text] : []),
    [onChange]
  )
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      updateValue(event.currentTarget.value),
    [updateValue]
  )
  const stepBy = useCallback(
    (direction: 1 | -1) => {
      if (direction < 0 && !canDecrease) {
        return
      }
      const start = current ?? field.min
      const next = start + direction * field.step
      // 按原有小数位显示，避免 5.1 减 5 变成 0.09999999999999964。
      const digits = Math.max(decimalPlaces(start), decimalPlaces(field.step))
      const rounded = digits <= 100 ? Number(next.toFixed(digits)) : next
      updateValue(String(Math.max(field.min, rounded)))
    },
    [canDecrease, current, field.min, field.step, updateValue]
  )
  const handleStep = useCallback(
    (event: MouseEvent<HTMLButtonElement>) =>
      stepBy(event.currentTarget.value === 'decrement' ? -1 : 1),
    [stepBy]
  )
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        stepBy(event.key === 'ArrowUp' ? 1 : -1)
      }
    },
    [stepBy]
  )
  return (
    <div className='grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-center'>
      <Label className='text-muted-foreground font-normal' htmlFor={id}>
        {field.label}
      </Label>
      <div className='flex flex-wrap items-center gap-2'>
        <ButtonGroup aria-label={`${field.label}调节`} className='w-36'>
          <Button
            aria-label={`${field.label}减少 ${field.step} ${field.unit}`}
            disabled={!canDecrease}
            onClick={handleStep}
            size='icon'
            type='button'
            value='decrement'
            variant='outline'
          >
            <MinusIcon aria-hidden='true' />
          </Button>
          <Input
            aria-describedby={invalid ? `${id}-error` : undefined}
            aria-invalid={invalid}
            className='border-foreground/12 bg-background [appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
            id={id}
            inputMode='decimal'
            min={field.min}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder='不限'
            step='any'
            type='number'
            value={value}
          />
          <Button
            aria-label={`${field.label}增加 ${field.step} ${field.unit}`}
            onClick={handleStep}
            size='icon'
            type='button'
            value='increment'
            variant='outline'
          >
            <PlusIcon aria-hidden='true' />
          </Button>
        </ButtonGroup>
        <span className='text-muted-foreground text-sm'>{field.unit}</span>
        {invalid ? (
          <p
            className='text-destructive w-full text-xs'
            id={`${id}-error`}
            role='alert'
          >
            请输入不小于 {field.min} 的数值。
          </p>
        ) : null}
      </div>
    </div>
  )
}
