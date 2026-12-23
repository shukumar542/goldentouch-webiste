import cors from "cors"
import express from "express"
import helmet from "helmet"
import { pinoHttp } from "pino-http"
import { env } from "./config/env.js"
import { logger } from "./lib/logger.js"
import { prisma } from "./lib/prisma.js"
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js"
import { filesRouter } from "./modules/files/files.routes.js"
import { apiRouter } from "./routes.js"

export function createApp() {
  const app = express()

  app.disable("x-powered-by")
  // Behind Vercel's proxy: use the X-Forwarded-For client address (rate limits, logs).
  app.set("trust proxy", 1)
  // Uploaded images are shown by the frontend (another origin in development).
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }))
  app.use(cors({ origin: env.corsOrigins }))
  // Dry logs and drawn signatures can be large JSON bodies.
  app.use(express.json({ limit: "3mb" }))
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === "/health" || req.url?.startsWith("/files/") === true },
      // One short line per request: method, url, status, time.
      serializers: { req: (req) => ({ method: req.method, url: req.url }), res: (res) => ({ status: res.statusCode }) },
      customSuccessMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}`,
    }),
  )

  app.get("/health", async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`
    res.json({ status: "ok", database: "ok" })
  })

  app.use("/files", filesRouter)
  app.use("/api/v1", apiRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
