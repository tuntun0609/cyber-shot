import { createClientOnlyFn } from '@tanstack/react-start'

const PREPARE_TIMEOUT_MS = 90_000
const createPngWorker = createClientOnlyFn(
  () =>
    new Worker(new URL('./hair-image.worker.ts', import.meta.url), {
      type: 'module',
    })
)

export function prepareHairPng(
  id: number,
  onResult: (png: Blob | null) => void
) {
  const controller = new AbortController()
  let worker: Worker | undefined
  const timer = window.setTimeout(() => finish(null), PREPARE_TIMEOUT_MS)

  function cancel() {
    window.clearTimeout(timer)
    controller.abort()
    worker?.terminate()
  }

  function finish(png: Blob | null) {
    if (!controller.signal.aborted) {
      cancel()
      onResult(png)
    }
  }

  async function load() {
    const response = await fetch(`/api/hair-image/${id}`, {
      signal: controller.signal,
    })
    if (!response.ok) {
      finish(null)
      return
    }
    const blob = await response.blob()
    if (controller.signal.aborted) {
      return
    }
    if (blob.type === 'image/png') {
      finish(blob)
      return
    }
    worker = createPngWorker()
    worker.onmessage = ({ data }: MessageEvent<Blob | null>) => finish(data)
    worker.onerror = () => finish(null)
    worker.postMessage(blob)
  }

  load().catch(() => finish(null))
  return cancel
}
