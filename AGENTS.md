# Restoration CRM

Restoration business CRM (clients, claims, jobs, estimates, scheduling, documents,
subcontractor payments) built with React 19, Vite 8, TypeScript and Tailwind CSS v4.
All data is in-memory demo data; there is no backend.

## Commands

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build
```

## Project structure

```
src/
  main.tsx              React entrypoint
  App.tsx               App shell: auth/role state, top-level state and module routing
  index.css             Global styles (Tailwind v4 import + app CSS)
  types/                Shared domain types (job, client, estimate, subcontractor, ...)
  data/                 Seed / demo data
  constants/            App-wide constants (pipeline stages)
  lib/                  Pure helpers (currency formatting, payment tier math)
  components/
    layout/             Sidebar, Header, navigation items
    ui/                 Reusable presentational components (InfoSection, ModuleHeader, ...)
  features/
    auth/               Login screen, role chooser, demo accounts
    dashboard/          KPIs, module preview
    jobs/               Kanban, table, calendar views, job details, drawer, new-job modal
    clients/ estimates/ subcontractors/ photos/ documents/ calendar/
    resources/          Job resources (equipment, materials, vehicles) and admin job receipts
    subcontractor-sheet/  Subcontractor purchase spreadsheet (receipt upload, job # links)
    vehicle-check/      Vehicle check spreadsheet (from the client's VEHICLE CHECK.xlsx)
    dry-log/            Daily drying log per job (levels → rooms → readings, report, PDF/Word export)
    settings/ reports/
    portals/            Technician, subcontractor and client portals (+ shared/)
  styles/               Extra global CSS imported from index.css (sheets.css)
docs/                   Role-wise feature list and backend guide (Bangla)
```

## Frontend-only simulations

- `src/lib/receiptReader.ts` fakes OCR for subcontractor receipts; replace it with the backend API call and keep its return shape.
- Vehicle-check problem notifications live only in memory (`App.tsx` → `notifications`).
- Excel downloads are real `.xlsx` files built in the browser (`src/lib/excel.ts`, loaded on demand).
- Dry logs auto-save to `localStorage` (`useDryLogs`, key `gtr.dryLogs.v1`) — the only data that survives a reload. PDF (jspdf) and Word (docx) are built in the browser and loaded on demand; "Email Report" does not send.
- Client logo: `public/logo.jpg`, referenced once via `BRAND_LOGO_URL` (`src/constants/brand.ts`) and rendered by `BrandLogo`; the dry log report, PDF and Word export use it too. Replace the file to change the logo everywhere.

## Conventions

- Import with the `@/` alias (maps to `src/`), e.g. `import type { Job } from "@/types/job"`.
- One component per file, file named after the component.
- Domain types live in `src/types`; don't redeclare them locally — use `Pick<Job, ...>` if a narrower shape is needed.
- Use `formatCurrency` / `formatCurrencyPrecise` from `@/lib/format` for money.
- Global element styles go inside `@layer base { ... }` in `src/index.css` so Tailwind utilities still apply.
