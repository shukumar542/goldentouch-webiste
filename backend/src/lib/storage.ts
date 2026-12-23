import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { mkdir, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { Readable } from "node:stream"
import type { Response } from "express"
import multer from "multer"
import { del, get, put } from "@vercel/blob"
import { env } from "../config/env.js"
import { badRequest } from "../utils/AppError.js"

/**
 * File storage for uploads (photos, receipts).
 * - On Vercel (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN set): files go to Vercel Blob, private by default.
 * - Without it (local development): files go to backend/uploads/.
 * Either way files are served only through short-lived signed URLs
 * (GET /files/:key?exp=&sig=), because <img> tags cannot send the Authorization header.
 */
export const UPLOAD_DIR = path.resolve("uploads")
const URL_TTL_SECONDS = 60 * 60 // 1 hour
/** Vercel functions accept request bodies up to 4.5 MB; the frontend shrinks photos before upload. */
const MAX_BYTES = env.blobEnabled ? 4 * 1024 * 1024 : 15 * 1024 * 1024

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "application/pdf": ".pdf",
}

/** multer in memory; images or PDF only. */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 20 },
  fileFilter: (_req, file, done) => {
    if (ALLOWED[file.mimetype]) done(null, true)
    else done(badRequest(`File type ${file.mimetype} is not allowed (images or PDF only)`))
  },
})

/** Saves an uploaded file and returns its storage key (e.g. "photos/2026/ab12….jpg"). */
export async function saveFile(folder: string, file: Express.Multer.File) {
  const key = `${folder}/${new Date().getFullYear()}/${randomBytes(16).toString("hex")}${ALLOWED[file.mimetype] ?? ""}`
  if (env.blobEnabled) {
    await put(key, file.buffer, { access: env.BLOB_ACCESS, contentType: file.mimetype, addRandomSuffix: false })
    return key
  }
  const target = path.join(UPLOAD_DIR, key)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, file.buffer)
  return key
}

export async function deleteFile(key: string | null | undefined) {
  if (!key) return
  if (env.blobEnabled) {
    await del(key).catch(() => undefined)
    return
  }
  await unlink(path.join(UPLOAD_DIR, key)).catch(() => undefined)
}

const sign = (key: string, exp: number) => createHmac("sha256", env.JWT_SECRET).update(`${key}:${exp}`).digest("base64url")

/** Relative URL the frontend can put straight into <img src>. */
export function signedUrl(key: string | null | undefined) {
  if (!key) return null
  const exp = Math.floor(Date.now() / 1000) + URL_TTL_SECONDS
  return `/files/${key}?exp=${exp}&sig=${sign(key, exp)}`
}

export function verifySignature(key: string, exp: string, sig: string) {
  const expiry = Number(exp)
  if (!Number.isFinite(expiry) || expiry < Date.now() / 1000) return false
  const expected = Buffer.from(sign(key, expiry))
  const given = Buffer.from(sig)
  return expected.length === given.length && timingSafeEqual(expected, given)
}

/** Resolves a key to a path inside UPLOAD_DIR, refusing anything that escapes it. */
export function filePath(key: string) {
  const resolved = path.resolve(UPLOAD_DIR, key)
  return resolved.startsWith(UPLOAD_DIR + path.sep) ? resolved : null
}

/** Streams a stored file to the response; resolves to false when it does not exist. */
export async function sendStoredFile(key: string, res: Response) {
  if (!/^[\w-]+\/\d{4}\/[a-f0-9]{32}\.\w+$/.test(key)) return false
  if (env.blobEnabled) {
    const blob = await get(key, { access: env.BLOB_ACCESS }).catch(() => null)
    if (!blob || blob.statusCode !== 200) return false
    res.setHeader("Content-Type", blob.headers.get("content-type") ?? "application/octet-stream")
    Readable.fromWeb(blob.stream as import("node:stream/web").ReadableStream).pipe(res)
    return true
  }
  const target = filePath(key)
  if (!target) return false
  return new Promise<boolean>((resolve) => {
    res.sendFile(target, (err) => resolve(!err))
  })
}
