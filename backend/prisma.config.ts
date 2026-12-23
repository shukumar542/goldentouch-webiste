import { defineConfig } from "prisma/config"

// Prisma CLI does not read .env by itself; load it if present (Node >= 20.12).
try {
  process.loadEnvFile(".env")
} catch {
  /* no .env file: rely on real environment variables */
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct connection; Neon on Vercel also provides a pooled DATABASE_URL.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
  },
})
