import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { mkdir, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import multer from "multer"
import { env } from "../config/env.js"
import { badRequest } from "../utils/AppError.js"

/**
 * Local-disk file storage in backend/uploads/. Files are served only through
 * short-lived signed URLs (GET /files/:key?exp=&sig=), because <img> tags cannot
 * send the Authorization header. Swap this module for S3/R2 later; keep the API.
 */
export const UPLOAD_DIR = path.resolve("uploads")
const URL_TTL_SECONDS = 60 * 60 // 1 hour
const MAX_BYTES = 15 * 1024 * 1024

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "application/pdf": ".pdf",
}

/** multer in memory; at most 20 files of 15 MB, images or PDF only. */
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
  const target = path.join(UPLOAD_DIR, key)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, file.buffer)
  return key
}

export async function deleteFile(key: string | null | undefined) {
  if (!key) return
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
