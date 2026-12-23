import { rateLimit } from "express-rate-limit"

/** Slows down password guessing and reset-email spam. Only failed requests count. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { code: "TOO_MANY_REQUESTS", message: "Too many attempts, please try again in a few minutes" } },
})
