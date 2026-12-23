/**
 * Uploads stay under the hosting limit (Vercel accepts request bodies up to 4.5 MB):
 * large photos are resized in the browser, and files are sent one per request.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024
const MAX_SIDE = 2400
const RESIZABLE = ["image/jpeg", "image/png", "image/webp"]

/** Resizes a large JPEG/PNG/WebP photo to at most 2400px on the long side (JPEG). Other files are returned as they are. */
export async function shrinkImage(file: File): Promise<File> {
  if (!RESIZABLE.includes(file.type) || file.size <= SHRINK_ABOVE_BYTES) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const context = canvas.getContext("2d")
    if (!context) return file
    context.fillStyle = "#ffffff" // PNG transparency becomes white in the JPEG
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" })
  } catch {
    return file // the browser could not read it; the server decides
  }
}

/**
 * Prepares each file (shrinking photos) and sends them one by one with `send`.
 * Stops with a clear message if a file is still too large.
 */
export async function uploadEach<T>(files: File[], send: (file: File) => Promise<T>): Promise<T[]> {
  const results: T[] = []
  for (const original of files) {
    const file = await shrinkImage(original)
    if (file.size > MAX_UPLOAD_BYTES)
      throw new Error(`"${original.name}" is larger than 4 MB. Please use a smaller file.`)
    results.push(await send(file))
  }
  return results
}
