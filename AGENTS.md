# Restoration CRM

Restoration business CRM for Golden Touch Restoration (clients, claims, jobs, estimates,
scheduling, documents + e-sign, subcontractor payments and purchases, vehicle checks, dry logs).

```
frontend/   React 19, Vite 8, TypeScript, Tailwind CSS v4 — talks to the backend through /api (Vite proxy)
backend/    Node.js, Express 5, PostgreSQL (Prisma 7), TypeScript — REST API under /api/v1
docs/       Role-wise feature list and backend design notes (Bangla)
```

Each app has its own `package.json`; run commands inside its folder. Start the backend first.

## Run locally

```bash
cd backend && npm run dev     # API at http://localhost:5000 (port 4000 is used by another local project)
cd frontend && npm run dev    # app at http://localhost:5173 — proxies /api and /files to :5000
```

First-time setup and demo logins: `backend/README.md`. Demo password for every seeded account: `Password123!`.

## Backend (`cd backend`)

```bash
npm run typecheck
npm run db:migrate  # after editing prisma/schema.prisma
npm run db:seed     # demo data from prisma/seed-data/demo.json (prisma migrate reset does not reseed)
```

- Layering: `modules/<name>/*.routes.ts` (role check + zod parse) → service/logic (Prisma, `recordAudit`) → DTO mapper (response shape, field hiding). Small modules keep all three in the routes file.
- Permissions follow `docs/03-permissions.md`: route-level `authorize(...roles)`, record scope in queries (`jobScope`), out-of-scope records → 404.
- Every write records an audit entry in the same transaction.
- `:id` params accept uuids or human codes (GTR-1048, CL-2401, SUB-101, EST-25-184, DOC-310).
- Uploads: `lib/storage.ts` (local `backend/uploads/`, served via signed `/files/...` URLs).
- Imports use relative paths with `.js` extensions (NodeNext ESM).

## Frontend (`cd frontend`)

```bash
npm run typecheck
npm run build      # typecheck + production build to dist/
```

```
src/
  main.tsx              React entrypoint
  App.tsx               Session (login / restore / sign out), role routing, screen handlers
  api/                  client.ts (fetch + token), types.ts (API shapes), adapters.ts (API ↔ src/types),
                        useCrmData.ts (loads data per role + every write action)
  index.css             Global styles (Tailwind v4 import + app CSS)
  types/                Domain types the screens use (job, client, estimate, ...)
  data/                 Static UI lists only (photo categories, resource options)
  constants/            App-wide constants (pipeline defaults, brand logo)
  lib/                  Pure helpers (currency, calendar dates, payment tiers, dry log, Excel/PDF/Word/ZIP export)
  components/           layout/ (Sidebar, Header, navigation) and ui/ (shared presentational components)
  features/
    auth/               Login (real API), reset password
    dashboard/ jobs/ clients/ estimates/ subcontractors/ photos/ documents/ calendar/
    resources/          Job equipment, materials, vehicles, admin receipts
    subcontractor-sheet/  Purchase spreadsheet (useSubcontractorSheet → /subcontractor-sheet)
    vehicle-check/      Vehicle check sheet (useVehicleChecks → /vehicle-checks)
    dry-log/            Daily drying log (useDryLogs → /dry-logs, debounced auto-save)
    payments/           Job → Payments tab: cheque scan/upload, per-service tracker, Rebuild installments (useJobPayments → /job-payments)
    settings/ reports/
    portals/            Technician, subcontractor and client portals (+ shared/)
  styles/               Extra global CSS imported from index.css (sheets.css, dryLog.css)
```

- The open page lives in the URL (`src/lib/router.ts`): `/clients-and-claims`, `/jobs/GTR-1048?tab=dry-log`, `/settings?section=users-and-roles`, portal tabs like `/schedule`. Reload and Back keep the page. Use `navigate()`, `usePathTab()` or `useQueryTab()` instead of local `useState` for page-level tabs.
- While the first data load runs, screens show skeletons (`components/ui/Skeleton.tsx`, `crm.ready`); `index.html` has a first-paint skeleton.
- Screens keep using `src/types`; `api/adapters.ts` converts. Add new API calls to `useCrmData` (or the feature hook) rather than inside components.
- Public pages: `/reset-password?token=` and `/sign?token=` (e-sign link) render before login.

## Deploy

Vercel, two projects from this repo (Root Directory `backend` / `frontend`): Neon Postgres, Vercel Blob for uploads, `VITE_API_URL` in the frontend. Steps and variables: `backend/README.md` → "Deploy on Vercel".

## Not connected yet (shown honestly in the UI)

- SMS. Email is connected through SMTP (`backend/src/lib/mailer.ts`, `SMTP_*` in `backend/.env`; Gmail for testing now, the client's mail later). Without `SMTP_*` messages are only logged. Send routes return `meta.emailSent`, and `GET /status` tells the UI whether email is set up.
- OCR: `backend/src/lib/receiptReader.ts` simulates reading subcontractor receipts; admin job receipts get one line to fill in by hand.
  Cheques are read for real in the browser with tesseract.js (`src/lib/chequeOcr.ts`); the engine and `eng.traineddata.gz` are served from `public/ocr/` (`scripts/copy-ocr-assets.mjs` copies the engine on dev/build), so nothing loads from a CDN.
- Version 2 (agreed with the client): OCR, CompanyCam / Giraffe360, SMS, cloud file storage.

## Good to know

- Payment tracker: an estimate's Service type feeds "Amount to be paid" for that service (all estimates of the service are summed; a typed-in amount overrides). Duplicate cheques (same file or same cheque number + amount) return 409 `DUPLICATE_CHEQUE` unless `allowDuplicate=true`.
- Excel, PDF (dry log, estimate), Word and photo ZIP files are built in the browser (`src/lib/excel.ts`, `dryLogExport.ts`, `estimatePdf.ts`, `photoZip.ts`).
- Job/event assignment pickers (`PersonSelect`, `TechnicianPicker`) take names from `/users/directory` and the subcontractor list (`PeopleOptions` in `src/types/people.ts`).
- Calendar days are `"YYYY-MM-DD"` strings (`src/lib/calendarDates.ts`); event times are wall-clock times stored as UTC.
- Demo dates in `seed.ts` are placed around the day the seed runs, so the calendar opens on a week with work in it.
- Client logo: `public/logo.jpg` via `BRAND_LOGO_URL` (`src/constants/brand.ts`), also used in the dry log report/PDF/Word.

## Conventions

- Import with the `@/` alias (maps to `src/`), e.g. `import type { Job } from "@/types/job"`.
- One component per file, file named after the component.
- Domain types live in `src/types`; don't redeclare them locally — use `Pick<Job, ...>` if a narrower shape is needed.
- Use `formatCurrency` / `formatCurrencyPrecise` from `@/lib/format` for money.
- Global element styles go inside `@layer base { ... }` in `src/index.css` so Tailwind utilities still apply.
