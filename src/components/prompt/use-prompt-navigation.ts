import type { MouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { SectionKey } from '@/lib/prompt/fields'
import { SECTIONS } from '@/lib/prompt/fields'

export const PROMPT_RESULT_ID = 'prompt-result'

export function promptSectionId(key: SectionKey) {
  return `module-${key}`
}

function expandSection(heading: HTMLElement) {
  if (heading.parentElement instanceof HTMLDetailsElement) {
    heading.parentElement.open = true
  }
}

// 展开目标后让原生锚点处理滚动、URL 和浏览器前进/后退。
export function preparePromptLink(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }
  const target = document.querySelector<HTMLElement>(event.currentTarget.hash)
  if (target) {
    expandSection(target)
    target.focus({ preventScroll: true })
  }
}

export function usePromptNavigation() {
  const workspaceRef = useRef<HTMLDivElement>(null)
  const tocRef = useRef<HTMLElement>(null)
  const resultRef = useRef<HTMLElement>(null)
  const [position, setPosition] = useState<{
    atResult: boolean
    key: SectionKey
  }>({ atResult: false, key: SECTIONS[0].key })

  useEffect(() => {
    const workspace = workspaceRef.current
    const toc = tocRef.current
    const result = resultRef.current
    if (!(workspace && toc && result)) {
      return
    }
    const headings = SECTIONS.flatMap(({ key }) => {
      const heading = workspace.querySelector<HTMLElement>(
        `#${promptSectionId(key)}`
      )
      return heading ? [{ heading, key }] : []
    })
    const [first] = headings
    if (!first) {
      return
    }
    let line = 0
    let stacked = false
    let frame = 0

    const track = () => {
      frame = 0
      const atPageEnd =
        window.scrollY > 0 &&
        Math.ceil(window.scrollY + window.innerHeight) >=
          document.documentElement.scrollHeight
      // 页底的多个锚点可能停在同一位置，优先保留显式跳转的模块。
      const linked = atPageEnd
        ? headings.find(
            ({ heading }) =>
              `#${heading.id}` === window.location.hash &&
              heading.getBoundingClientRect().top >= line - 1
          )
        : undefined
      if (
        stacked &&
        !linked &&
        (atPageEnd || result.getBoundingClientRect().top <= line + 1)
      ) {
        setPosition((prev) =>
          prev.atResult ? prev : { ...prev, atResult: true }
        )
        return
      }
      const { key } =
        linked ??
        headings.findLast(
          ({ heading }) =>
            atPageEnd || heading.getBoundingClientRect().top <= line + 1
        ) ??
        first
      setPosition((prev) =>
        prev.key === key && !prev.atResult ? prev : { atResult: false, key }
      )
    }

    function schedule() {
      if (!frame) {
        frame = window.requestAnimationFrame(track)
      }
    }

    const measure = () => {
      // 窄屏目录在表单上方吸顶；跳转与高亮共用实际的 scroll-margin。
      stacked = getComputedStyle(toc).position === 'sticky'
      workspace.style.setProperty(
        '--prompt-toc-height',
        `${toc.offsetHeight}px`
      )
      line =
        Number.parseFloat(getComputedStyle(first.heading).scrollMarginTop) || 0
      schedule()
    }
    const followHash = () => {
      const id = window.location.hash.slice(1)
      const target = headings.find(({ heading }) => heading.id === id)?.heading
      if (target) {
        expandSection(target)
        target.scrollIntoView({ block: 'start' })
      } else if (id === result.id && stacked) {
        result.scrollIntoView({ block: 'start' })
      }
      schedule()
    }

    measure()
    followHash()
    const observer = new ResizeObserver(measure)
    observer.observe(toc)
    observer.observe(result)
    for (const { heading } of headings) {
      if (heading.parentElement) {
        observer.observe(heading.parentElement)
      }
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    window.addEventListener('hashchange', followHash)
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
      window.removeEventListener('hashchange', followHash)
    }
  }, [])

  return { position, resultRef, tocRef, workspaceRef }
}
