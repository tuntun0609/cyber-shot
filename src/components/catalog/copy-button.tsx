'use client'

import type { VariantProps } from 'class-variance-authority'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { buttonVariants } from '@/components/ui/button'
import { Button } from '@/components/ui/button'
import type { CopyPosition, PromptCopySource } from '@/lib/analytics'
import { getActionTracker } from '@/lib/analytics'
import * as m from '@/paraglide/messages'

export function useCopy(
  promptSource?: PromptCopySource,
  position?: CopyPosition
) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = useCallback(
    async (text: string) => {
      const track = getActionTracker()
      const data = promptSource && {
        copy_source: promptSource,
        ...(position && { copy_position: position }),
      }
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        if (data) {
          track('copy_prompt_failed', data)
        }
        // 剪贴板不可用时用户仍可手动选中文字复制
        toast.error(m.copy_button_copy_failed_select_the_text_and_copy_it_ma())
        return false
      }
      if (data) {
        track('copy_prompt', data)
      }
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1500)
      toast.success(m.copy_button_copied_to_clipboard())
      return true
    },
    [promptSource, position]
  )

  return { copied, copy }
}

export function CopyButton({
  className,
  copiedLabel = m.copy_button_copied(),
  label,
  position,
  promptSource,
  size,
  text,
  variant = 'outline',
}: VariantProps<typeof buttonVariants> & {
  className?: string
  copiedLabel?: string
  label: string
  position?: CopyPosition
  promptSource: PromptCopySource
  text: string
}) {
  const { copied, copy } = useCopy(promptSource, position)
  const handleClick = useCallback(() => copy(text), [copy, text])
  const caption = copied ? copiedLabel : label

  return (
    <Button
      className={className}
      data-copied={copied || undefined}
      data-copy-source={promptSource}
      onClick={handleClick}
      size={size}
      variant={variant}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span aria-live='polite'>{caption}</span>
    </Button>
  )
}
