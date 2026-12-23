import { downloadBlob } from "@/lib/dryLogReport"
import type { PropertyPhoto } from "@/types/photo"

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
}

const folder = (text: string) => text.replace(/[\\/:*?"<>|]+/g, "-").trim()

// ─── Minimal ZIP writer ─────────────────────────────────────────
// Photos are already compressed, so files are stored as they are
// (ZIP "stored" method, no compression). Format: PKWARE APPNOTE 4.3.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

const crc32 = (data: Uint8Array) => {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i += 1) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** DOS date/time fields used by ZIP headers. */
const dosDateTime = (date: Date) => ({
  time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
  day: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
})

/** Builds a ZIP archive from path → bytes (UTF-8 file names). */
export function buildZip(files: { path: string; data: Uint8Array }[]) {
  const encoder = new TextEncoder()
  const { time, day } = dosDateTime(new Date())
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0

  for (const file of files) {
    const name = encoder.encode(file.path)
    const crc = crc32(file.data)
    const size = file.data.length

    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true) // local file header signature
    local.setUint16(4, 20, true) // version needed
    local.setUint16(6, 0x0800, true) // flags: UTF-8 names
    local.setUint16(8, 0, true) // method: stored
    local.setUint16(10, time, true)
    local.setUint16(12, day, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, size, true)
    local.setUint32(22, size, true)
    local.setUint16(26, name.length, true)
    local.setUint16(28, 0, true)
    parts.push(new Uint8Array(local.buffer), name, file.data)

    const entry = new DataView(new ArrayBuffer(46))
    entry.setUint32(0, 0x02014b50, true) // central directory signature
    entry.setUint16(4, 20, true) // version made by
    entry.setUint16(6, 20, true) // version needed
    entry.setUint16(8, 0x0800, true)
    entry.setUint16(10, 0, true)
    entry.setUint16(12, time, true)
    entry.setUint16(14, day, true)
    entry.setUint32(16, crc, true)
    entry.setUint32(20, size, true)
    entry.setUint32(24, size, true)
    entry.setUint16(28, name.length, true)
    entry.setUint32(42, offset, true) // where the local header starts
    central.push(new Uint8Array(entry.buffer), name)

    offset += 30 + name.length + size
  }

  const centralSize = central.reduce((sum, part) => sum + part.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true) // end of central directory
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, centralSize, true)
  end.setUint32(16, offset, true)

  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], {
    type: "application/zip",
  })
}

/**
 * Downloads the photos as one ZIP, in folders by job and category:
 * GTR-1048/Initial Damage - Pre-Mitigation/PH-201.jpg
 * Returns how many photos could not be fetched (they are left out).
 */
export async function downloadPhotosZip(photos: PropertyPhoto[], fileName: string) {
  const files: { path: string; data: Uint8Array }[] = []
  let failed = 0
  await Promise.all(
    photos.map(async (photo) => {
      try {
        const response = await fetch(photo.url)
        if (!response.ok) throw new Error(String(response.status))
        const blob = await response.blob()
        const extension = EXTENSIONS[blob.type] ?? "jpg"
        files.push({
          path: `${folder(photo.jobId)}/${folder(photo.category)}/${photo.id}.${extension}`,
          data: new Uint8Array(await blob.arrayBuffer()),
        })
      } catch {
        failed += 1
      }
    }),
  )
  if (files.length === 0) throw new Error("No photos could be downloaded")
  // Readable names, numbered per folder: GTR-1048/<category>/GTR-1048-01.jpg
  files.sort((a, b) => a.path.localeCompare(b.path))
  const counters = new Map<string, number>()
  const named = files.map((file) => {
    const dir = file.path.slice(0, file.path.lastIndexOf("/"))
    const number = (counters.get(dir) ?? 0) + 1
    counters.set(dir, number)
    const job = dir.split("/")[0]
    const extension = file.path.slice(file.path.lastIndexOf("."))
    return { ...file, path: `${dir}/${job}-${String(number).padStart(2, "0")}${extension}` }
  })
  downloadBlob(buildZip(named), fileName)
  return failed
}
