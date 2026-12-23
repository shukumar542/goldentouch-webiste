import { pino } from "pino"
import { env } from "../config/env.js"

export const logger = pino({
  level: env.NODE_ENV === "test" ? "silent" : env.isProduction ? "info" : "debug",
  redact: ["req.headers.authorization", "*.password", "*.passwordHash", "*.token"],
  transport: env.isProduction ? undefined : { target: "pino-pretty", options: { colorize: true, ignore: "pid,hostname" } },
})
