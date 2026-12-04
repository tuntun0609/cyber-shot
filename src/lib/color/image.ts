import { sniffImageExtension } from '@/lib/admin/image'
import { canvasBlob } from '@/lib/canvas'
import * as m from '@/paraglide/messages'
import { regionBounds } from './analysis'
import { grayChannel } from './color-space'
import type { Pixels, Region, SourceImage } from './types'

const MAX_FILE_SIZE = 20 * 1024 * 1024
const MAX_PIXELS = 40_000_000
export const ANALYSIS_LONG_EDGE = 1280

export function canvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', {
    colorSpace: 'srgb',
    willReadFrequently: true,
  })
  if (!context) {
    throw new Error(m.image_cannot_read_the_image_use_a_browser_with_c())
  }
  return context
}

export async function loadSourceImage(file: File): Promise<SourceImage> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(m.image_each_image_must_be_20_mb_or_smaller())
  }
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (!sniffImageExtension(header)) {
    throw new Error(m.image_choose_a_jpg_png_or_webp_image())
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (cause) {
    throw new Error(m.image_could_not_decode_the_image_the_file_may_be(), {
      cause,
    })
  }
  try {
    if (bitmap.width * bitmap.height > MAX_PIXELS) {
      throw new Error(m.image_limit_40_megapixels_resize_the_image_and_r())
    }
    const ratio = Math.min(
      1,
      ANALYSIS_LONG_EDGE / Math.max(bitmap.width, bitmap.height)
    )
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    const context = canvasContext(canvas)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    const blob = await canvasBlob(canvas)
    return {
      id: crypto.randomUUID(),
      name: file.name || m.image_pasted_image_png(),
      originalWidth: bitmap.width,
      originalHeight: bitmap.height,
      width: canvas.width,
      height: canvas.height,
      data: pixels.data,
      url: URL.createObjectURL(blob),
    }
  } finally {
    bitmap.close()
  }
}

export function sourceCanvas(pixels: Pixels): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = pixels.width
  canvas.height = pixels.height
  canvasContext(canvas).putImageData(
    new ImageData(
      new Uint8ClampedArray(pixels.data),
      pixels.width,
      pixels.height
    ),
    0,
    0
  )
  return canvas
}

export function grayscaleCanvas(pixels: Pixels): HTMLCanvasElement {
  const canvas = sourceCanvas(pixels)
  const context = canvasContext(canvas)
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < image.data.length; i += 4) {
    const gray = grayChannel(
      image.data[i],
      image.data[i + 1],
      image.data[i + 2]
    )
    image.data[i] = gray
    image.data[i + 1] = gray
    image.data[i + 2] = gray
  }
  context.putImageData(image, 0, 0)
  return canvas
}

export function previewCanvas(
  pixels: Pixels,
  region: Region | null,
  kind: 'original' | 'gray',
  maxLongEdge = 400
): HTMLCanvasElement {
  const bounds = regionBounds(pixels, region)
  const width = Math.max(1, bounds.right - bounds.x)
  const height = Math.max(1, bounds.bottom - bounds.y)
  const ratio = Math.min(1, maxLongEdge / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * ratio))
  canvas.height = Math.max(1, Math.round(height * ratio))
  const context = canvasContext(canvas)
  const source =
    kind === 'gray' ? grayscaleCanvas(pixels) : sourceCanvas(pixels)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    source,
    bounds.x,
    bounds.y,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height
  )
  return canvas
}
