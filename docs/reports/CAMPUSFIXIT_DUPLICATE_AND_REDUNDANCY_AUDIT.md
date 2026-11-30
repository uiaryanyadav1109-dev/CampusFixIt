# CampusFixIt — Duplicate Code, Files, Folders & Redundancy Audit

## 1. Summary

- **Total candidates discovered:** 36
- **Confirmed duplicates:** 5 (file validation constants in `reports.ts`, `drafts.ts`, `report/new/page.tsx`; Zod enums in `reports.ts` vs `enums.ts`; `AREA_TYPES` divergent naming; `Priority`/`ReportStatus` type aliases; `eslint-config-prettier` & `vite-tsconfig-paths` unused deps)
- **Confirmed unused files:** 9 files + 2 empty placeholder directories + 12 redundant `.gitkeep` files
- **Consolidated implementations:** 4 (`src/schemas/reports.ts`, `src/schemas/drafts.ts`, `src/app/(app)/report/new/page.tsx`, `package.json`)
- **Removed files:** 9 (`src/components/ReportCard.tsx`, 3 empty `src/server/*.ts` stubs, 5 Next.js starter SVGs in `public/`) + 12 redundant `.gitkeep` files in populated directories
- **Removed folders:** 2 empty placeholder folders (`src/components/admin/`, `src/components/reports/`)
- **Removed dependencies:** 2 unused `devDependencies` (`eslint-config-prettier`, `vite-tsconfig-paths`); moved `@types/leaflet` from `dependencies` to `devDependencies`
- **Potential duplicates / unreferenced items preserved:** 16 (documented below for manual review)

---

## 2. Detailed Findings

| Item | Location | Type | Verification | Action | Reason |
|---|---|---|---|---|---|
| File validation constants | `src/schemas/reports.ts`, `src/schemas/drafts.ts`, `src/app/(app)/report/new/page.tsx` | CONFIRMED DUPLICATE | Verified against `src/lib/file-validation.ts` | **Consolidated** | Imported `ALLOWED_MIME_TYPES`, `MAX_FILE_SIZE_BYTES`, `MAX_REPORT_IMAGES` from `@/lib/file-validation` |
| Zod status/priority/media enums | `src/schemas/reports.ts` | CONFIRMED DUPLICATE | Verified against `src/schemas/enums.ts` | **Consolidated** | Imported `ReportStatusEnum`, `PriorityEnum`, `MediaKindEnum` from `./enums` |
| `eslint-config-prettier`, `vite-tsconfig-paths` | `package.json` | CONFIRMED UNUSED | Verified 0 references in `eslint.config.mjs`, `vitest.config.ts`, `src/` | **Removed** | Unused devDependencies (`vitest.config.ts` uses built-in `tsconfigPaths: true`) |
| `@types/leaflet` in `dependencies` | `package.json` | REDUNDANT IMPLEMENTATION | Verified type-only package | **Moved** | Moved from `dependencies` to `devDependencies` |
| `ReportCard.tsx` | `src/components/ReportCard.tsx` | CONFIRMED UNUSED | Verified 0 imports in `src/`, `tests/`, `scripts/` | **Removed** | Replaced by inline report cards/tables across `my-reports`, `dashboard`, `staff/tasks` |
| Empty server stubs | `src/server/analytics.ts`, `assignments.ts`, `reports.ts` | CONFIRMED UNUSED | Read files (`export {}` only) + 0 imports | **Removed** | Empty placeholder files left from scaffolding |
| Default Next.js starter SVGs | `public/{file,globe,next,vercel,window}.svg` | CONFIRMED UNUSED | Verified 0 references across `src/`, `tests/`, configs | **Removed** | Unused template SVGs |
| Empty component folders & `.gitkeep`s | `src/components/{admin,reports}/`, 12 `.gitkeep`s | CONFIRMED UNUSED | Verified directories empty or already populated | **Removed** | Redundant git placeholder files |
| `AppHeader.tsx` | `src/components/AppHeader.tsx` | REDUNDANT IMPLEMENTATION | Still imported by `src/app/not-found.tsx` | **Preserved** | Active consumer in `not-found.tsx`; candidate to migrate to `PublicNavbar` |
| `ListSkeleton`, `TableSkeleton` | `src/components/LoadingSkeleton.tsx` | POTENTIAL DUPLICATE | 0 external imports (`DashboardSkeleton` is used) | **Preserved** | Reusable UI skeleton primitives; safe to keep |
| 3 report creation pipelines | `reports/route.ts`, `server/drafts.ts`, `convert-to-report/route.ts` | POTENTIAL DUPLICATE | Behavioral differences (tx, audit, email, draft/post linking) | **Preserved** | Requires targeted service extraction with full E2E coverage |
| Inline `user.role` checks vs `can()` | 20+ API routes in `src/app/api/v1/` | REDUNDANT IMPLEMENTATION | Each route has specific scope/department logic | **Preserved** | High risk of auth regression without per-route E2E tests |
| `Action` dot/colon aliases | `src/lib/permissions.ts` | REDUNDANT IMPLEMENTATION | Used across `tests/unit/` and API routes | **Preserved** | Backward compatibility with existing permission tests |
| Inline Zod schemas in routes | 16 API routes in `src/app/api/v1/` | REDUNDANT IMPLEMENTATION | Active route validators | **Preserved** | Candidate for gradual extraction to `src/schemas/` |
| Hardcoded SLA labels in UI | `admin/page.tsx`, `community/[id]/page.tsx` | REDUNDANT IMPLEMENTATION | UI display strings | **Preserved** | Candidate to derive from `SLA_DEFAULTS` in `src/lib/sla.ts` |
| `AREA_TYPES` naming divergence | `src/lib/reporting-config.ts` vs `src/schemas/map.ts` | INTENTIONAL DUPLICATION | Different domain scopes (room types vs GIS area enums) | **Preserved** | Different valid value sets; kept separate to avoid breaking wizard/map |
| `STATUS_BADGES` in email templates | `src/lib/email/templates.ts` | INTENTIONAL DUPLICATION | HTML email inline CSS cannot use Tailwind | **Preserved** | Required for email client compatibility |
| `mock-data.ts` & `community-mock-store.ts` | `src/lib/` | INTENTIONAL DUPLICATION | Referenced as fallback stores in API routes & `admin/reports` | **Preserved** | Active fallback/seed infrastructure |
| `classroom.webp`, `corridor.webp` | `public/images/campus/` | POTENTIAL DUPLICATE | 0 JSX references (`hero-campus.webp` is used) | **Preserved** | Campus media assets preserved for manual review |
| `scripts/{test-db-connection,storage-cleanup,verify-*}.ts` | `scripts/` | POTENTIAL DUPLICATE | Not in `package.json` scripts or CI | **Preserved** | Manual operational/diagnostic scripts |
| `react-hook-form`, `@hookform/resolvers`, `vite`, `@tailwindcss/turbopack`, `@typescript-eslint/*` | `package.json` | POTENTIAL DUPLICATE | Indirect/tooling usage (`vite` used by `vitest`) | **Preserved** | Preserved to avoid breaking ESLint/Vitest/Tailwind tooling |

---

## 3. Consolidations

1. **Report & Draft Validation Constants (`src/schemas/reports.ts`, `src/schemas/drafts.ts`, `src/app/(app)/report/new/page.tsx`)**
   - **Retained Implementation:** `src/lib/file-validation.ts` (`MAX_FILE_SIZE_BYTES`, `MAX_REPORT_IMAGES`, `ALLOWED_MIME_TYPES`).
   - **Why:** Single authoritative security/validation source used by binary magic-byte validation (`validateImageBuffer`).
   - **Verification:** `npm run typecheck`, `npm run test` (including `tests/unit/storage.test.ts` and `tests/api/drafts.test.ts`), and `npx next build --webpack` passed.

2. **Zod Domain Enums (`src/schemas/reports.ts`)**
   - **Retained Implementation:** `src/schemas/enums.ts` (`ReportStatusEnum`, `PriorityEnum`, `MediaKindEnum`).
   - **Why:** Eliminated duplicate inline `z.enum(...)` lists in `transitionReportSchema` and `attachMediaSchema`.
   - **Verification:** `npm run typecheck` and `npm run test` passed.

3. **Dependency Hygiene (`package.json`)**
   - Removed unused `eslint-config-prettier` and `vite-tsconfig-paths`; moved `@types/leaflet` to `devDependencies`.

---

## 4. Deletions

All deletions were verified to have **zero** direct, indirect, dynamic, framework, script, or test references:
- `src/components/ReportCard.tsx`
- `src/server/analytics.ts`, `src/server/assignments.ts`, `src/server/reports.ts` (1-line `export {}` stubs)
- `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`
- `src/components/admin/`, `src/components/reports/` (empty `.gitkeep`-only folders)
- 12 redundant `.gitkeep` files inside populated directories

---

## 5. Preserved Candidates (`POTENTIAL DUPLICATE — NOT REMOVED — REQUIRES MANUAL VERIFICATION`)

- `src/components/AppHeader.tsx` (still rendered by `src/app/not-found.tsx`).
- Report creation pipelines across `POST /api/v1/reports`, `src/server/drafts.ts`, and `POST /api/v1/community/posts/[id]/convert-to-report`.
- Inline `user.role` checks across 20+ API routes vs `can()` in `src/lib/permissions.ts`.
- `scripts/test-db-connection.ts` (overlaps `scripts/db-check.ts` and imports `dotenv`).
- `public/images/campus/classroom.webp` and `corridor.webp`.
- `react-hook-form`, `@hookform/resolvers`, `@tailwindcss/turbopack`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `vite` in `package.json`.

---

## 6. Verification Results

- **TypeScript (`npm run typecheck`):** **Passed** (0 errors).
- **Unit & API Integration Tests (`npm run test`):** **Passed** — 23/23 test files, 158/158 tests passed.
- **Production Build (`npx next build --webpack`):** **Passed** — compiled cleanly and generated all 77 routes.
- **ESLint (`npm run lint`):** **Failed (exit code 1)** — 105 pre-existing problems (58 errors, 47 warnings) across unrelated files in `src/` (primarily `react-hooks/set-state-in-effect` and unused imports in existing pages/components).
- **E2E Tests (`npm run test:e2e`):** Not executed in this cleanup pass.

---

## 7. Remaining Issues

1. **Auto-close SLA window drift:** `src/app/api/cron/auto-close/route.ts` and `src/server/workflow.ts` enforce 48 hours while `docs/API_SPEC.md` documents 7 days.
2. **Pre-existing ESLint errors:** `react-hooks/set-state-in-effect` and unused imports across existing `admin/*`, `community/*`, and shared UI components should be cleaned up in a dedicated lint-fix pass.
3. **API permission & creation consolidation:** Centralizing inline `user.role` checks into `can()` and unifying the 3 report creation pipelines into one transactional service (`src/server/reports.ts`) remains recommended once E2E regression tests are run alongside it.
