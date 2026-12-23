// Build step on Vercel: generate the Prisma client, apply pending migrations,
// optionally load the demo data (SEED_DEMO_DATA=true), then compile TypeScript.
import { execSync } from "node:child_process"

const run = (command) => execSync(command, { stdio: "inherit" })

run("npx prisma generate")
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Add it in Vercel → Settings → Environment Variables.")
  process.exit(1)
}
run("npx prisma migrate deploy")
if (process.env.SEED_DEMO_DATA === "true") {
  console.log("SEED_DEMO_DATA=true: loading demo data (only fills empty tables). Remove this variable afterwards.")
  run("npx prisma db seed")
}
run("npx tsc -p tsconfig.build.json")
