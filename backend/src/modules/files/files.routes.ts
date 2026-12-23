import { Router } from "express"
import { sendStoredFile, verifySignature } from "../../lib/storage.js"
import { notFound } from "../../utils/AppError.js"

/** GET /files/<key>?exp=&sig= — serves uploads (local disk or Vercel Blob) through signed, expiring URLs. */
export const filesRouter = Router()

filesRouter.get("/{*key}", async (req, res) => {
  const key = ([] as string[]).concat(req.params.key ?? []).join("/")
  const { exp, sig } = req.query as { exp?: string; sig?: string }
  if (!exp || !sig || !verifySignature(key, exp, sig)) throw notFound("File")
  res.setHeader("Cache-Control", "private, max-age=3600")
  const sent = await sendStoredFile(key, res)
  if (!sent && !res.headersSent) throw notFound("File")
})
