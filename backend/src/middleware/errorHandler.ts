import type { NextFunction, Request, Response } from "express"
import multer from "multer"
import { ZodError } from "zod"
import { Prisma } from "../generated/prisma/client.js"
import { logger } from "../lib/logger.js"
import { AppError } from "../utils/AppError.js"

type ErrorBody = { error: { code: string; message: string; details?: unknown } }

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: `Route ${req.method} ${req.path} not found` } } satisfies ErrorBody)
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const send = (status: number, code: string, message: string, details?: unknown) =>
    res.status(status).json({ error: { code, message, ...(details === undefined ? {} : { details }) } } satisfies ErrorBody)

  if (err instanceof AppError) return send(err.status, err.code, err.message, err.details)

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }))
    return send(400, "VALIDATION_ERROR", "Some fields are invalid", details)
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return send(409, "CONFLICT", "A record with this value already exists", { fields: err.meta?.target })
    if (err.code === "P2025") return send(404, "NOT_FOUND", "Record not found")
    if (err.code === "P2003") return send(409, "CONFLICT", "This record is linked to other records")
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 15 MB)" : err.code === "LIMIT_FILE_COUNT" ? "Too many files (max 20)" : err.message
    return send(400, "UPLOAD_ERROR", message)
  }

  // Malformed JSON body from express.json()
  if (err instanceof SyntaxError && "body" in err) return send(400, "BAD_JSON", "Request body is not valid JSON")

  logger.error({ err, method: req.method, path: req.path }, "Unhandled error")
  return send(500, "INTERNAL_ERROR", "Something went wrong")
}
