self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  let bitmap: ImageBitmap | undefined
  try {
    bitmap = await createImageBitmap(data)
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('2D canvas unavailable')
    }
    context.drawImage(bitmap, 0, 0)
    self.postMessage(await canvas.convertToBlob({ type: 'image/png' }))
  } catch {
    self.postMessage(null)
  } finally {
    bitmap?.close()
  }
}
