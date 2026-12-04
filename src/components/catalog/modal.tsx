import type { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { useRouter } from '@tanstack/react-router'
import { XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCallback, useRef } from 'react'
import { LanguagePicker } from '@/components/site/language-picker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import * as m from '@/paraglide/messages'

export function Modal({
  children,
  onDismiss,
  title,
}: {
  children: ReactNode
  onDismiss?: () => void
  title: string
}) {
  const router = useRouter()
  const previewRef = useRef<HTMLDivElement>(null)

  const handleOpenChange = useCallback(
    (open: boolean, details: DialogPrimitive.Root.ChangeEventDetails) => {
      if (open) {
        return
      }
      // Base UI 也在 document 监听 Esc，让上层登录弹窗独自处理这次按键。
      if (
        details.reason === 'escape-key' &&
        details.event.target instanceof Element
      ) {
        const dialog = details.event.target.closest('[role="dialog"]')
        if (dialog && dialog !== previewRef.current) {
          details.cancel()
          details.allowPropagation()
          return
        }
      }
      if (onDismiss) {
        onDismiss()
      } else {
        router.history.back()
      }
    },
    [onDismiss, router]
  )

  return (
    <Dialog defaultOpen onOpenChange={handleOpenChange}>
      <DialogContent
        className='max-h-[92svh] w-[min(68rem,94vw)] gap-2 overflow-y-auto overscroll-contain px-4 pt-3 pb-4 sm:max-w-none sm:px-6 sm:pb-6'
        ref={previewRef}
        showCloseButton={false}
      >
        <DialogTitle className='sr-only'>{title}</DialogTitle>
        <DialogDescription className='sr-only'>
          {m.modal_resource_details_prompt_copying_and_refere()}
        </DialogDescription>
        <div className='flex items-center justify-end gap-1'>
          <LanguagePicker />
          <DialogClose
            aria-label={m.facet_close()}
            render={<Button size='icon' variant='ghost' />}
          >
            <XIcon aria-hidden='true' />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}
