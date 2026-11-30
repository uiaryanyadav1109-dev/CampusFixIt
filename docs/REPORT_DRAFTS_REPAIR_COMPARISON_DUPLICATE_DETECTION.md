# CampusFixIt — Draft Autosave, Before/After Repair Comparison & Duplicate Issue Detection Report

**Date:** November 30, 2026  
**Verification Basis:** `npm run typecheck` (0 errors), `npm run test` (18/18 suites, 133/133 tests passed), `npx next build --webpack` (68/68 routes compiled, exit code 0).

---

## 1. Database & Migration Changes

- **Schema (`prisma/schema.prisma`):**
  - Added `enum DraftStatus` (`ACTIVE`, `SUBMITTED`, `DISCARDED`).
  - Added `model ReportDraft` (`userId`, `title`, `description`, `categoryId`, `categoryName`, `building`, `floor`, `room`, `locationDirections`, `facilityDetails`, `priority`, `currentStep`, `status`, `version`, `submittedReportId`, `duplicateWarningReviewed`, `lastAutosavedAt`, indexed by `[userId, status, updatedAt]`).
  - Added `model DraftAttachment` (`draftId`, `key`, `filename`, `mimeType`, `sizeBytes`, `uploadedById`).
  - Added `duplicateWarningReviewed` (`Boolean @default(false)`) to `model Report`.
- **Migration Applied (Non-Destructive):**
  - `prisma/migrations/20261130071903_add_report_drafts_and_duplicate_review/migration.sql` applied to Neon PostgreSQL.
- **Storage Orphan Cleanup (`scripts/storage-cleanup.ts`):**
  - Updated `referencedKeys` to include `prisma.draftAttachment.findMany({ select: { key: true } })` so draft photos are never purged during cleanup.

---

## 2. Feature 1 — Report Drafts & Automatic Saving

- **Backend Service & Schemas:**
  - `src/schemas/drafts.ts`: Zod validation for draft fields and up to 5 image attachments (`image/jpeg`, `image/png`, `image/webp`, max 5 MB).
  - `src/server/drafts.ts`: `computeDraftProgress()` and transactional `submitDraftToReport()` (generates `ticketNo` only on submission, copies `DraftAttachment` -> `ReportMedia`, creates `StatusHistory` & `AuditLog`, marks draft `SUBMITTED`, and prevents duplicate submission).
- **APIs Created:**
  - `GET / POST /api/v1/drafts`
  - `GET / PATCH / DELETE /api/v1/drafts/[id]` (optimistic concurrency via `expectedVersion` returning `409 VERSION_CONFLICT`)
  - `POST /api/v1/drafts/[id]/submit`
- **UI & Navigation:**
  - `src/app/(app)/drafts/page.tsx`: Drafts list with thumbnails, completion progress bar, last autosaved timestamp, **Continue editing** (`/report/new?draftId=<id>`), **Delete** with confirmation dialog, and empty state CTA.
  - `src/app/(app)/report/new/page.tsx`: Debounced autosave (800ms), immediate signed upload persistence (`POST /api/v1/uploads/sign`), live save-state indicator (`Saving…`, `Saved`, `Unsaved changes`, `Save failed — Retry`), and draft resume.
  - Added `Saved Drafts` (`/drafts`) to `src/lib/navigation.ts` and `src/middleware.ts`.
- **Security Decisions:**
  - Drafts are strictly private (`draft.userId === user.id`); staff and admins cannot view another user's drafts.
  - Storage keys are validated via `verifyStorageKeyOwner(user.id, key)`.
  - Drafts do not generate ticket numbers, SLA deadlines, or analytics entries until submitted.

---

## 3. Feature 2 — Before/After Repair Comparison

- **Interactive Comparison Slider (`src/components/ImageComparisonSlider.tsx`):**
  - Supports multi-photo pair selection when multiple `BEFORE` or `AFTER` photos exist.
  - Side-by-side toggle and draggable slider with `touch-action: none` on the divider handle so mobile scrolling is not disrupted.
  - Keyboard accessible (`ArrowLeft`, `ArrowRight`, `Home`, `End`, `role="slider"`, `aria-valuenow`).
  - Graceful fallback when one side is missing or an image URL expires/fails.
- **Report Detail & Verification (`src/app/(app)/reports/[id]/ReportDetailClient.tsx`):**
  - Dedicated **Repair Evidence** section showing BEFORE/AFTER slider, staff assignee, `resolvedAt` date, verification status, and repair notes.
  - Reporter/Admin verification actions on `RESOLVED` reports:
    - **Confirm resolution** (`PATCH /api/v1/reports/[id]/status` -> `CLOSED`).
    - **Problem still exists** -> requires a reopen reason (`PATCH /api/v1/reports/[id]/status` -> `IN_PROGRESS` via `src/server/workflow.ts`).
  - Wired discussion comments to `POST /api/v1/reports/[id]/comments`.

---

## 4. Feature 3 — Duplicate Issue Detection

- **Matching Engine (`src/server/duplicate-detection.ts`):**
  - Indexed query over active statuses (`SUBMITTED`, `VERIFIED`, `ASSIGNED`, `IN_PROGRESS`) plus `RESOLVED` within `RESOLVED_WINDOW_DAYS = 7` (excluding `REJECTED` and `CLOSED`).
  - Explainable scoring combining normalized location match (`building`, `floor`, `room`), category match, and stop-word-filtered Jaccard keyword similarity (`LIKELY_DUPLICATE >= 0.70`, `POSSIBLE_DUPLICATE >= 0.40`, `SIMILAR_DIFFERENT >= 0.25`).
- **API (`POST /api/v1/reports/duplicates`):**
  - Authenticated (`withAuth`), rate-limited (`60 req/min`), Zod-validated, and privacy-scoped (omits reporter personal details and hides private `thumbnailUrl` from unauthorized users).
- **UI (`src/components/DuplicateWarningPanel.tsx` & `/report/new`):**
  - Debounced check while filling location/category/description and server-side check before final submission.
  - Three non-blocking user actions: **View existing report**, **This is the same issue**, and **Continue reporting a different issue** (records `duplicateWarningReviewed = true`).

---

## 5. Test Results & Deployment Notes

- **TypeScript (`npm run typecheck`):** Passed (**0 errors**).
- **Automated Tests (`npm run test`):** Passed (**18/18 files, 133/133 tests**), including:
  - `tests/api/drafts.test.ts` (7 tests)
  - `tests/unit/duplicate-detection.test.ts` (3 tests)
- **Production Build (`npx next build --webpack`):** Passed (**68/68 routes**, exit code 0).
- **Deployment / Migration Steps:** Run `npx prisma migrate deploy` and `npx prisma generate` on deployment. No new environment variables are required beyond the existing PostgreSQL, NextAuth, and storage settings.
