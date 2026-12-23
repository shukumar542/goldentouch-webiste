# Restoration CRM — Backend

Node.js + Express 5 + PostgreSQL (Prisma 7) + TypeScript. REST API under `/api/v1`.
Design notes (Bangla): [`../docs/`](../docs/) — data models, permissions, endpoint plan.

Covers every screen of the frontend: auth, users & roles, clients, jobs & pipeline, estimates,
subcontractors & payment tiers, photos (uploads), documents & e-sign, calendar & notifications,
job resources & receipts, subcontractor purchase spreadsheet, vehicle checks, dry logs, settings,
audit log. The frontend (`../frontend`) uses it through the Vite proxy.

## Setup

Needs Node 20.19+ and a running PostgreSQL (no Docker).

```bash
cd backend
npm install
cp .env.example .env      # then set DATABASE_URL and JWT_SECRET
npm run db:migrate        # create tables (prisma migrate dev)
npm run db:seed           # demo data + one login per role
npm run dev               # http://localhost:5000  (health: /health)
```

| Script | |
| --- | --- |
| `npm run dev` | Dev server with reload (tsx watch) |
| `npm run build` / `npm start` | Compile to `dist/` / run the build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:migrate` | New migration from `prisma/schema.prisma` changes |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Demo data (re-runnable; blocks for photos, documents, etc. only fill empty tables) |
| `npm run db:reset` | Erase the database and re-run migrations — then run `db:seed` again |
| `npm run db:studio` | Browse the database |

## Deploy on Vercel

Two Vercel projects from the same GitHub repo: **backend** (Root Directory `backend`) and **frontend** (Root Directory `frontend`).

- `backend/api/index.js` exports the Express app as one serverless function; `vercel.json` sends every path to it.
- `npm run vercel-build` (`scripts/vercel-build.mjs`): `prisma generate` → `prisma migrate deploy` → optional seed (`SEED_DEMO_DATA=true`) → `tsc`.
- Database: Neon (Vercel → Storage). Migrations use `DATABASE_URL_UNPOOLED` when present, the app uses `DATABASE_URL`.
- Files: Vercel Blob (Storage → Blob, Private). With `BLOB_STORE_ID` (newer stores, Vercel OIDC) or `BLOB_READ_WRITE_TOKEN` set, uploads are stored as private blobs and served through the signed `/files/...` URLs. Request bodies are limited to 4.5 MB on Vercel, so the frontend shrinks photos and uploads one file per request.

Backend environment variables: `DATABASE_URL` (+ `DATABASE_URL_UNPOOLED`, added by Neon), `BLOB_STORE_ID` (added by Blob; older stores add `BLOB_READ_WRITE_TOKEN`), `JWT_SECRET` (new, 48+ random characters), `APP_URL` and `CORS_ORIGIN` (the frontend address), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `SEED_PASSWORD`, and for the first deploy only `SEED_DEMO_DATA=true`.

Frontend environment variable: `VITE_API_URL` = the backend address (no trailing slash). `frontend/vercel.json` serves `index.html` for every path so `/sign?token=` and `/reset-password` links work.

## Demo logins (after seeding)

Password for all: `Password123!` (`SEED_PASSWORD` in `.env`).

| Role | Email |
| --- | --- |
| admin | admin@goldentouch.example.com |
| office_staff | office@goldentouch.example.com |
| technician | technician@goldentouch.example.com (Jamie Foster) — also darius.cole@, a.grant@, k.price@ |
| subcontractor | partner@goldentouch.example.com (Peak Roofing) |
| client | client@goldentouch.example.com (Sarah Mitchell) |

The seed reads `prisma/seed-data/demo.json`, a snapshot of the original frontend demo data.

## Structure

```
prisma/
  schema.prisma         Tables (snake_case in PostgreSQL)
  migrations/           SQL migrations — commit these
  seed.ts, seed-data/   Demo seed
src/
  server.ts             Starts the HTTP server, graceful shutdown
  app.ts                Express app: helmet, cors, json, logging, /health, /api/v1, errors
  routes.ts             Mounts module routers
  config/env.ts         Validated environment variables
  lib/                  prisma, logger, jwt, password, mailer (SMTP via nodemailer, logs when SMTP_* is empty), storage (uploads), receiptReader (simulated OCR)
  middleware/           authenticate, authorize, errorHandler, rateLimit
  modules/<name>/       *.routes.ts (HTTP + zod parsing) → *.service.ts (logic, DB) → *.serializer.ts (response shape);
                        smaller modules keep all three in the routes file
  utils/                AppError, pagination, formatting
  generated/prisma/     Prisma client (generated, git-ignored)
uploads/                Uploaded photos and receipts (git-ignored)
```

## Conventions

- **Responses:** `{ data }`, lists `{ data, meta: { page, limit, total, totalPages } }`, errors `{ error: { code, message, details? } }`.
- **Auth:** `Authorization: Bearer <token>` (JWT). Every request re-reads the user, so deactivating a user or changing a password signs them out at once (`token_version`).
- **Permissions** ([`docs/03-permissions.md`](../docs/03-permissions.md)): `authorize(...roles)` on the route for the role check; services add the record scope (`jobScope`). Records outside a user's scope return **404**, not 403.
- **Field hiding:** money fields (estimate, paid, subcontractor outstanding) only go to admin and office staff; a subcontractor sees only its own row on a job.
- **Audit:** every write calls `recordAudit()` inside the same transaction, with before/after of the changed fields.
- **Money** is `DECIMAL(12,2)` in the database and a number in JSON. Dates are `YYYY-MM-DD`.
- **Ids:** `:id` accepts the uuid or the human code (GTR-1048, CL-2401, SUB-101, EST-25-184, DOC-310).
- **Files:** multipart uploads (images or PDF, 15 MB, 20 files) are stored in `uploads/` and returned as signed `/files/...?exp=&sig=` URLs valid for 1 hour.
- **Calendar times** are business wall-clock times stored as UTC (the screens show them as entered).
- Validate input with zod in the route (`schema.parse(req.body)`); a `ZodError` becomes a 400 automatically. Express 5 forwards thrown/async errors to the error handler — no try/catch needed.

## Endpoints

`A` admin · `O` office staff · `T` technician · `S` subcontractor · `C` client · 🔒 own records only.
All paths are under `/api/v1` except `/health` and `/files/...`.

| Method | Path | Roles |
| --- | --- | --- |
| POST | `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | public (failed attempts rate limited) |
| GET / PATCH | `/auth/me` | all |
| POST | `/auth/change-password`, `/auth/logout`, `/auth/logout-all` | all |
| GET / POST | `/sign/:token` — e-sign link from the email | public |
| GET | `/status` — `{ email }`: is email set up | signed in |
| POST | `/dry-logs/:job/email` — to, subject, message, fileName, pdfBase64 (report PDF attached) | A O T (own jobs) |
| GET | `/me/jobs` | T🔒 S🔒 C🔒 |
| GET · POST `/read` | `/me/notifications` | all |
| GET / POST · GET / PATCH `/:id` | `/users` | A |
| GET | `/users/directory?role=` | A O |
| GET / POST | `/clients` | A O |
| GET / PATCH | `/clients/:id` | A O, C🔒 (contact fields only) |
| GET / POST · GET / PATCH `/:id` · PUT `/:id/payment-schedule` | `/subcontractors` | A O |
| GET | `/subcontractors/me` | S🔒 |
| GET | `/pipeline-stages` | all |
| PUT (names list) · POST · PATCH / DELETE `/:id` · PUT `/order` | `/pipeline-stages` | A |
| GET / POST | `/jobs` (filters: `q, stageId, type, priority, carrier, payment, clientId, managerId, technicianId, subcontractorId, active, from, to, sort, page, limit`) | A O |
| GET | `/jobs/:id` | A O, T🔒 S🔒 C🔒 |
| PATCH `/jobs/:id`, `/jobs/:id/stage` · POST `/jobs/:id/complete` | | A O |
| POST | `/jobs/:id/progress` (a technician's update moves the job to "In Progress") | T🔒 S🔒 |
| GET | `/jobs/:id/activity` | A O |
| GET · GET / PUT `/:job` | `/job-resources` (receipts only for admin) | A O T🔒 |
| POST | `/job-resources/:job/receipts` (multipart `files`) | A |
| GET / POST · GET / PATCH `/:id` · POST `/:id/send` | `/estimates` | A O |
| GET · POST (multipart `files`, `job`, `category`, `caption`) | `/photos` | A O T🔒 S🔒 |
| DELETE | `/photos/:id` | A O |
| GET | `/document-templates` | A O |
| POST | `/document-templates` (name, body; only `{{Client_Name}}`, `{{Property_Address}}`, `{{Claim_Number}}`, `{{Estimate_Total}}`) | A |
| PATCH | `/document-templates/:id` | A |
| GET · GET `/:id` | `/documents` | A O, C🔒 (sent documents) |
| POST · PATCH `/:id/status` · POST `/:id/send` | `/documents` | A O |
| POST | `/documents/:id/view`, `/documents/:id/sign` | C🔒 |
| GET | `/events` | A O, T🔒 S🔒 |
| POST · PATCH / DELETE `/:id` · POST `/:id/notify` | `/events` | A O |
| GET · POST `/receipts` (multipart) · PATCH `/purchases/:id` | `/subcontractor-sheet` | A, S🔒 |
| GET · POST · PATCH `/:id` · PUT `/:id/results/:itemId` | `/vehicle-checks` | A O T |
| DELETE `/:id` · POST `/vehicles`, `/people`, `/items` | `/vehicle-checks` | A |
| GET · GET / POST / PUT `/:job` · POST `/:job/versions` · POST `/:job/versions/:id/restore` | `/dry-logs` | A O T🔒 |
| GET · PUT | `/settings/custom-fields` | read A O · write A |
| GET / PUT | `/settings/system` | A |
| GET · PUT | `/settings/payment-defaults` | read A O · write A |
| GET | `/dashboard/metrics` | A O |
| GET | `/audit-logs` | A |

## Not connected yet

- **SMS** is not connected. **Email** goes out through SMTP when `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS` are set (see `.env.example`; for Gmail use an App Password). The server checks the SMTP login at startup ("Email: SMTP login OK"). Emails: password reset, e-sign link, estimate, dry log report (PDF attached). Without `SMTP_*` they are written to the server log.
- **OCR:** `src/lib/receiptReader.ts` returns simulated lines for subcontractor receipts; admin job receipts get one line to fill in. Replace with a document-AI call and keep the return shape.
- **File storage** is local disk; swap `src/lib/storage.ts` for S3/R2 in production.
- Progress notes are stored in the audit log.
