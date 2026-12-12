import { ChevronDownIcon, ListIcon } from 'lucide-react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useCallback, useEffect, useRef } from 'react'
import { CopyButton } from '@/components/catalog/copy-button'
import { SECTIONS } from '@/lib/prompt/fields'
import { fieldLabel } from '@/lib/prompt/ui-label'
import * as m from '@/paraglide/messages'
import {
  PROMPT_RESULT_ID,
  preparePromptLink,
  promptSectionId,
  usePromptNavigation,
} from './use-prompt-navigation'

const tocColumns = {
  gridTemplateRows: `repeat(${Math.ceil(SECTIONS.length / 2)}, auto)`,
}

function handleTocKey(event: KeyboardEvent<HTMLElement>) {
  const disclosure = event.currentTarget.closest('details')
  if (event.key === 'Escape' && disclosure?.open) {
    disclosure.open = false
    disclosure.querySelector('summary')?.focus({ preventScroll: true })
  }
}

export function PromptWorkspace({
  children,
  form,
  output,
}: {
  children: ReactNode
  form: ReactNode
  output: string
}) {
  const { position, resultRef, tocRef, workspaceRef } = usePromptNavigation()
  const listRef = useRef<HTMLOListElement>(null)
  const section =
    SECTIONS.find(({ key }) => key === position.key) ?? SECTIONS[0]
  const activeId = position.atResult
    ? PROMPT_RESULT_ID
    : promptSectionId(section.key)
  const revealCurrent = useCallback(() => {
    const list = listRef.current
    if (
      !list?.closest('details')?.open ||
      list.scrollHeight <= list.clientHeight
    ) {
      return
    }
    const link = list.querySelector(`a[href="#${activeId}"]`)
    if (link) {
      // 只滚动目录列表，不移动正在编辑的表单。
      const bounds = list.getBoundingClientRect()
      const item = link.getBoundingClientRect()
      if (item.top < bounds.top) {
        list.scrollTop += item.top - bounds.top
      } else if (item.bottom > bounds.bottom) {
        list.scrollTop += item.bottom - bounds.bottom
      }
    }
  }, [activeId])
  useEffect(revealCurrent, [revealCurrent])

  return (
    <>
      <a
        className='focus:bg-background sr-only focus:not-sr-only focus:fixed focus:top-16 focus:z-20 focus:rounded-full focus:px-3 focus:py-1'
        href='#prompt-toc'
      >
        {m.prompt_workspace_jump_to_section_list()}
      </a>
      <div
        className='flex flex-col gap-3 [--prompt-anchor-top:calc(4rem+var(--prompt-toc-height,0px))] [overflow-anchor:none] min-[680px]:grid min-[680px]:grid-cols-[minmax(0,1fr)_clamp(16.25rem,34%,30rem)] min-[680px]:items-start min-[680px]:gap-6 min-[680px]:[--prompt-anchor-top:5rem]'
        ref={workspaceRef}
      >
        <div className='min-w-0 space-y-3'>{form}</div>
        <aside
          aria-label={m.prompt_workspace_prompt_workspace()}
          className='min-[680px]:bg-card min-[680px]:ring-foreground/8 contents min-[680px]:sticky min-[680px]:top-20 min-[680px]:flex min-[680px]:max-h-[calc(100dvh-6rem)] min-[680px]:min-w-0 min-[680px]:flex-col min-[680px]:overflow-y-auto min-[680px]:rounded-3xl min-[680px]:ring-1'
        >
          <nav
            aria-label={m.prompt_workspace_sections()}
            className='bg-background sticky top-(--site-header-height) z-10 order-first border-b min-[680px]:static min-[680px]:z-auto min-[680px]:shrink-0 min-[680px]:bg-transparent'
            ref={tocRef}
          >
            <details className='group/toc' onToggle={revealCurrent} open>
              <summary
                className='flex cursor-pointer list-none items-center gap-2 py-3 text-sm font-medium min-[680px]:px-5 [&::-webkit-details-marker]:hidden'
                id='prompt-toc'
              >
                <ListIcon aria-hidden className='size-4' />
                {m.prompt_workspace_sections()}
                <span className='text-muted-foreground border-l pl-2 text-xs font-normal'>
                  {position.atResult
                    ? m.case_gallery_full_prompt()
                    : fieldLabel(section.label.zh)}
                </span>
                <span
                  aria-hidden
                  className='text-muted-foreground ml-auto text-xs font-normal'
                >
                  <span className='group-open/toc:hidden'>
                    {m.prompt_workspace_expand()}
                  </span>
                  <span className='hidden group-open/toc:inline'>
                    {m.prompt_workspace_collapse()}
                  </span>
                </span>
                <ChevronDownIcon
                  aria-hidden
                  className='text-muted-foreground size-4 group-open/toc:rotate-180'
                />
              </summary>
              <ol
                className='mb-3 grid max-h-[min(11.25rem,30svh)] grid-flow-col grid-cols-2 gap-x-3 overflow-y-auto overscroll-contain min-[680px]:mx-5 min-[680px]:max-h-[min(15rem,36svh)]'
                ref={listRef}
                style={tocColumns}
              >
                {SECTIONS.map(({ key, label }) => (
                  <li className='border-l' key={key}>
                    <a
                      aria-current={
                        activeId === promptSectionId(key)
                          ? 'location'
                          : undefined
                      }
                      className='text-muted-foreground can-hover:hover:text-foreground aria-[current=location]:border-foreground aria-[current=location]:text-foreground -ml-px block border-l-2 border-transparent py-1 pl-3 text-sm leading-snug focus-visible:-outline-offset-2 aria-[current=location]:font-medium'
                      href={`#${promptSectionId(key)}`}
                      onClick={preparePromptLink}
                      onKeyDown={handleTocKey}
                    >
                      {fieldLabel(label.zh)}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
          <section
            aria-labelledby='prompt-result-title'
            className='bg-card ring-foreground/8 flex min-h-0 min-w-0 scroll-mt-(--prompt-anchor-top) flex-col gap-4 rounded-3xl p-5 ring-1 min-[680px]:rounded-none min-[680px]:ring-0 [&>:not(pre)]:shrink-0'
            id={PROMPT_RESULT_ID}
            ref={resultRef}
            tabIndex={-1}
          >
            <h2 className='font-medium' id='prompt-result-title'>
              {m.case_gallery_full_prompt()}
            </h2>
            {children}
          </section>
        </aside>
      </div>
      <div className='bg-background/90 fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t p-3 backdrop-blur-md min-[680px]:hidden'>
        <a
          className='border-input inline-flex h-9 flex-1 items-center justify-center rounded-full border text-sm font-medium'
          href={`#${position.atResult ? promptSectionId(section.key) : PROMPT_RESULT_ID}`}
          onClick={preparePromptLink}
        >
          {position.atResult
            ? m.prompt_workspace_back_to({
                v0: String(fieldLabel(section.label.zh)),
              })
            : m.prompt_workspace_view_result()}
        </a>
        {output ? (
          <CopyButton
            className='flex-1'
            label={m.prompt_tool_copy_prompt()}
            promptSource='prompt_tool'
            text={output}
            variant='default'
          />
        ) : null}
      </div>
    </>
  )
}
