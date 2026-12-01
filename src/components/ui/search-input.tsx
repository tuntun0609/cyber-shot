import type {
  ChangeEvent,
  ComponentProps,
  CompositionEvent,
  KeyboardEvent,
} from 'react'
import { useCallback, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'

const IME_PROCESS_KEY_CODE = 229

interface SearchInputProps
  extends Pick<
    ComponentProps<'input'>,
    'aria-label' | 'className' | 'placeholder'
  > {
  clearOnEscape?: boolean
  onSearch: (query: string) => void | Promise<void>
  value: string
}

export function SearchInput({
  clearOnEscape,
  onSearch,
  value,
  ...props
}: SearchInputProps) {
  const [draft, setDraft] = useState<string | undefined>(undefined)
  const composing = useRef<boolean>(false)
  const pending = useRef<{ query: string } | null>(null)

  const commit = useCallback(
    async (query: string) => {
      if (query === (pending.current?.query ?? value)) {
        setDraft(pending.current?.query)
        return
      }

      const request = { query }
      pending.current = request
      setDraft(query)
      try {
        await onSearch(query)
      } finally {
        // Only release the draft after the latest search, never mid-composition.
        if (pending.current === request) {
          pending.current = null
          if (!composing.current) {
            setDraft(undefined)
          }
        }
      }
    },
    [onSearch, value]
  )

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const query = event.currentTarget.value
      if (composing.current || (event.nativeEvent as InputEvent).isComposing) {
        setDraft(query)
      } else {
        commit(query)
      }
    },
    [commit]
  )
  const startComposition = useCallback(
    (event: CompositionEvent<HTMLInputElement>) => {
      composing.current = true
      setDraft(event.currentTarget.value)
    },
    []
  )
  const endComposition = useCallback(
    (event: CompositionEvent<HTMLInputElement>) => {
      composing.current = false
      commit(event.currentTarget.value)
    },
    [commit]
  )
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (
        clearOnEscape &&
        event.key === 'Escape' &&
        !composing.current &&
        !event.nativeEvent.isComposing &&
        event.nativeEvent.keyCode !== IME_PROCESS_KEY_CODE
      ) {
        event.preventDefault()
        commit('')
      }
    },
    [clearOnEscape, commit]
  )

  return (
    <Input
      {...props}
      onChange={handleChange}
      onCompositionEnd={endComposition}
      onCompositionStart={startComposition}
      onKeyDown={handleKeyDown}
      type='search'
      value={draft ?? value}
    />
  )
}
