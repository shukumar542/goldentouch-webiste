import { z } from "zod"

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  APP_URL: z.string().url().default("http://localhost:5173"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  // Email: leave SMTP_HOST empty to only log messages instead of sending them.
  SMTP_HOST: z.string().trim().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().trim().default(""),
  // Google shows App Passwords in groups of four; the spaces are not part of it.
  SMTP_PASS: z.string().default("").transform((value) => value.replace(/\s+/g, "")),
  MAIL_FROM: z.string().trim().default(""),
  // Files: on Vercel uploads go to Blob storage, otherwise to backend/uploads/.
  // Older stores use BLOB_READ_WRITE_TOKEN; newer (private) stores use BLOB_STORE_ID with Vercel's OIDC token.
  BLOB_READ_WRITE_TOKEN: z.string().trim().default(""),
  BLOB_STORE_ID: z.string().trim().default(""),
  BLOB_ACCESS: z.enum(["private", "public"]).default("private"),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  console.error("Invalid environment variables (see .env.example):")
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join(".")}: ${issue.message}`)
  process.exit(1)
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean),
  isProduction: parsed.data.NODE_ENV === "production",
  blobEnabled: Boolean(parsed.data.BLOB_READ_WRITE_TOKEN || parsed.data.BLOB_STORE_ID),
  mailEnabled: Boolean(parsed.data.SMTP_HOST && parsed.data.SMTP_USER && parsed.data.SMTP_PASS),
}
