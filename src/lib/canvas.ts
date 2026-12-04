import * as m from '@/paraglide/messages'
export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error(m.canvas_image_export_failed_try_again()))
      }
    }, 'image/png')
  })
}
