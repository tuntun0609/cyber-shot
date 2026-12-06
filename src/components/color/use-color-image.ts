import { createClientOnlyFn } from '@tanstack/react-start'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getActionTracker } from '@/lib/analytics'
import { loadSourceImage } from '@/lib/color/image'
import type {
  AnalysisResponse,
  AnalysisSettings,
  Region,
  SourceImage,
} from '@/lib/color/types'
import * as m from '@/paraglide/messages'

// 不让 SSR 构建解析浏览器线程的 URL，避免在 workerd 启动时依赖 import.meta.url。
const createAnalysisWorker = createClientOnlyFn(
  () =>
    new Worker(new URL('../../lib/color/analysis.worker.ts', import.meta.url), {
      type: 'module',
    })
)

export function useColorImage(settings: AnalysisSettings) {
  const [source, setSource] = useState<SourceImage | null>(null)
  const [region, setRegion] = useState<Region | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [response, setResponse] = useState<{
    key: string
    data: AnalysisResponse
  } | null>(null)
  const sourceRef = useRef<SourceImage | null>(null)
  const lastAnalyzedId = useRef<string>(undefined)
  const generation = useRef(0)
  const { colors, neutralChroma, highChroma } = settings
  const key = `${source?.id}/${colors}/${neutralChroma}/${highChroma}/${JSON.stringify(region)}`
  const current = response?.key === key ? response.data : null

  useEffect(
    () => () => {
      generation.current += 1
      if (sourceRef.current) {
        URL.revokeObjectURL(sourceRef.current.url)
      }
    },
    []
  )

  const loadFile = useCallback(async (file: File) => {
    generation.current += 1
    const ticket = generation.current
    setLoading(true)
    setLoadError(null)
    try {
      const image = await loadSourceImage(file)
      if (ticket !== generation.current) {
        URL.revokeObjectURL(image.url)
        return
      }
      if (sourceRef.current) {
        URL.revokeObjectURL(sourceRef.current.url)
      }
      sourceRef.current = image
      setSource(image)
      setRegion(null)
    } catch (error) {
      if (ticket === generation.current) {
        setLoadError(
          error instanceof Error
            ? error.message
            : m.use_color_image_could_not_read_the_image()
        )
      }
    } finally {
      if (ticket === generation.current) {
        setLoading(false)
      }
    }
  }, [])

  const clear = useCallback(() => {
    generation.current += 1
    if (sourceRef.current) {
      URL.revokeObjectURL(sourceRef.current.url)
    }
    sourceRef.current = null
    setSource(null)
    setRegion(null)
    setResponse(null)
    setLoadError(null)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!source) {
      return
    }
    let worker: Worker | undefined
    let disposed = false
    let deadline: ReturnType<typeof setTimeout> | undefined
    const track = getActionTracker()
    const finish = (data: AnalysisResponse) => {
      if (!disposed) {
        setResponse({ key, data })
        if (data.success && lastAnalyzedId.current !== source.id) {
          lastAnalyzedId.current = source.id
          track('color_analysis_complete')
        }
      }
      clearTimeout(deadline)
      worker?.terminate()
    }
    const timer = setTimeout(() => {
      try {
        worker = createAnalysisWorker()
        worker.onmessage = (event: MessageEvent<AnalysisResponse>) => {
          finish(
            event.data.success
              ? event.data
              : { success: false, error: m.color_analysis_failed() }
          )
        }
        worker.onerror = (event) => {
          event.preventDefault()
          finish({
            success: false,
            error:
              m.use_color_image_the_analysis_worker_could_not_start_choose(),
          })
        }
        deadline = setTimeout(
          () =>
            finish({
              success: false,
              error: m.use_color_image_analysis_timed_out_try_a_smaller_image(),
            }),
          30_000
        )
        worker.postMessage({
          pixels: {
            width: source.width,
            height: source.height,
            data: source.data,
          },
          region,
          settings: { colors, neutralChroma, highChroma },
        })
      } catch {
        finish({
          success: false,
          error: m.use_color_image_could_not_start_local_analysis_try_another(),
        })
      }
    }, 120)
    return () => {
      disposed = true
      clearTimeout(timer)
      clearTimeout(deadline)
      worker?.terminate()
    }
  }, [source, region, key, colors, neutralChroma, highChroma])

  return {
    source,
    region,
    setRegion,
    loadFile,
    clear,
    busy: loading || Boolean(source && !current),
    error: loadError ?? (current && !current.success ? current.error : null),
    result: current?.success ? current.result : null,
  }
}

export type ColorImageState = ReturnType<typeof useColorImage>
