import { Router } from "express"
import { filePath, verifySignature } from "../../lib/storage.js"
import { notFound } from "../../utils/AppError.js"

/** GET /files/<key>?exp=&sig= — serves uploads through signed, expiring URLs. */
export const filesRouter = Router()

filesRouter.get("/{*key}", (req, res) => {
  const key = ([] as string[]).concat(req.params.key ?? []).join("/")
  const { exp, sig } = req.query as { exp?: string; sig?: string }
  const target = filePath(key)
  if (!target || !exp || !sig || !verifySignature(key, exp, sig)) throw notFound("File")
  res.setHeader("Cache-Control", "private, max-age=3600")
  res.sendFile(target, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: { code: "NOT_FOUND", message: "File not found" } })
  })
})
