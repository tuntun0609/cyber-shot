import { CheckIcon, ChevronDownIcon, CopyIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useCallback, useState } from 'react'
import { useCopy } from '@/components/catalog/copy-button'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { itemPrompts } from '@/lib/catalog/view'
import { COPY_PROMPT_LABELS } from '@/lib/catalog/view'
import { cn } from '@/lib/utils'
import * as m from '@/paraglide/messages'

export function CardPromptCopy({
  alwaysVisible,
  options,
  selected,
}: ReturnType<typeof itemPrompts> & { alwaysVisible: boolean }) {
  const [language, setLanguage] = useState(selected.locale)
  const { copied, copy } = useCopy('catalog_card')
  const current =
    options.find((option) => option.locale === language) ?? selected
  const label = COPY_PROMPT_LABELS[current.locale]()
  const caption = copied ? m.copy_button_copied() : label

  const handleCopy = useCallback(
    async (event: MouseEvent<HTMLElement>) => {
      const { locale } = event.currentTarget.dataset
      const target =
        options.find((option) => option.locale === locale) ?? current
      if (await copy(target.text)) {
        setLanguage(target.locale)
      }
    },
    [copy, current, options]
  )

  return (
    <ButtonGroup
      aria-label={m.prompt_tool_copy_prompt()}
      className={cn(
        'bg-popover text-popover-foreground ring-foreground/8 absolute right-2 bottom-2 max-w-[calc(100%-1rem)] rounded-full shadow-sm ring-1 group-hover/card:pointer-events-auto group-hover/card:opacity-100 group-has-focus-visible/card:opacity-100 has-aria-expanded:opacity-100 motion-safe:transition-opacity',
        !alwaysVisible && 'can-hover:pointer-events-none can-hover:opacity-0'
      )}
    >
      <Button
        className='data-copied:text-success h-8 min-w-0 shrink px-2.5 pointer-coarse:h-11'
        data-copied={copied || undefined}
        data-copy-source={alwaysVisible ? 'catalog_card' : undefined}
        onClick={handleCopy}
        size='xs'
        title={label}
        variant='ghost'
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        <span aria-live='polite' className='truncate'>
          {caption}
        </span>
      </Button>
      <span aria-hidden className='bg-border h-4 w-px shrink-0 self-center' />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={m.item_detail_prompt_language()}
              className='pointer-coarse:size-11'
              size='icon'
              variant='ghost'
            />
          }
        >
          <ChevronDownIcon className='size-3.5' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-max' side='top'>
          {options.map((option) => (
            <DropdownMenuItem
              className='pointer-coarse:min-h-11'
              data-locale={option.locale}
              key={option.locale}
              onClick={handleCopy}
            >
              {COPY_PROMPT_LABELS[option.locale]()}
              {option.locale === current.locale && (
                <CheckIcon aria-hidden className='ml-auto size-3.5' />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  )
}
