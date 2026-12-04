import type { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useCallback, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

export function Modal({
  children,
  title,
}: {
  children: ReactNode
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
      router.history.back()
    },
    [router]
  )

  return (
    <Dialog defaultOpen onOpenChange={handleOpenChange}>
      <DialogContent
        className='max-h-[92svh] w-[min(68rem,94vw)] overflow-y-auto overscroll-contain p-4 sm:max-w-none sm:p-6'
        ref={previewRef}
      >
        <DialogTitle className='sr-only'>{title}</DialogTitle>
        <DialogDescription className='sr-only'>
          素材详情，可复制提示词和下载参考图
        </DialogDescription>
        <div className='pt-8 sm:pt-4'>{children}</div>
      </DialogContent>
    </Dialog>
  )
}
