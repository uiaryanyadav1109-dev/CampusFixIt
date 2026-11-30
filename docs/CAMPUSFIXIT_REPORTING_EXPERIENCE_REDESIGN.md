# CampusFixIt — Complete Damage Reporting Experience Redesign

**Date:** November 30, 2026  
**Verification Basis:** `npm run typecheck` (0 errors), `npm run test` (19/19 suites, 136/136 tests passed), `npx next build --webpack` (68/68 routes compiled, exit code 0).

---

## 1. Existing Problems Discovered (Phase 1 Audit)

1. **Mock Master Data in Wizard:** `/report/new` previously imported `MOCK_CATEGORIES` and `MOCK_LOCATIONS` instead of reading live categories and locations from `/api/v1/categories` and `/api/v1/locations`.
2. **Missing Subcategories & Smart Titles:** Users had no subcategory guidance and no automatic issue title generation.
3. **Rigid Room-Only Location Flow:** Outdoor pathways, parking lots, corridors, and common areas lacked an Area Type selector and Location Confirmation summary, and `?qrToken=` facility QR prefill was not wired.
4. **Arbitrary Priority Selection:** Ordinary reporters could directly pick priority instead of answering observable impact & safety questions.
5. **Fake Ticket Fallback:** Previously, if submission failed, `/report/new` generated a client-side fake `CPD-2026-...` reference ID instead of preserving the draft and reporting the real error.

---

## 2. UX & Architectural Changes

### 2.1 Master Data & Progressive Configuration (`src/lib/reporting-config.ts`)
- Maps real database categories (`Electrical`, `Plumbing`, `Furniture`, `Civil`, `IT and Network`, `Lab Equipment`, `Sanitation`, `Other`) to plain-language descriptions, subcategories, context-sensitive description placeholders, and category-specific impact questions.
- `buildSmartTitle()` generates clear default titles (e.g., `"Fan not working in A-101"`), editable by the user.
- `deriveSuggestedPriority()` converts observable impact answers into `NORMAL` or `HIGH` priority suggestions (preventing arbitrary self-assigned `CRITICAL`) and triggers a prominent safety notice when hazard indicators are checked—without inventing fake emergency phone numbers.

### 2.2 QR-Assisted Location Lookup (`src/app/api/v1/locations/route.ts`)
- Added optional `?qrToken=<token>` filter to `GET /api/v1/locations` so scanning a facility QR code (`/report/new?qrToken=...`) prefills building, floor, and room from PostgreSQL for user confirmation while continuing to omit `qrToken` from list responses.

### 2.3 Redesigned 4-Stage Wizard (`src/app/(app)/report/new/page.tsx`)
1. **Step 1 — Problem:** Database-backed category cards with Lucide icons, dynamic subcategory chips, and auto-generated editable title.
2. **Step 2 — Location:** Area Type selector (`Classroom`, `Washroom`, `Corridor`, `Parking`, `Outdoor Pathway`, etc.), cascading Building → Floor → Room/Area from PostgreSQL, optional Facility/Asset & Directions, QR prefill confirmation banner, and Location Summary card.
3. **Step 3 — Details, Impact & Evidence:** "What happened?" with dynamic placeholder, category-aware impact checkboxes, safety notice when hazardous, up to 5 photos (JPEG/PNG/WebP, max 5 MB each) via mobile camera, desktop webcam modal (with automatic stream cleanup), drag-and-drop, or file picker, plus per-photo captions, replace, retry, and remove.
4. **Step 4 — Review & Duplicate Detection:** Grouped review cards (**Problem**, **Location**, **Impact & Evidence**) with per-section **Edit** buttons, non-blocking `DuplicateWarningPanel`, and double-click-protected transactional submission via `/api/v1/drafts/[id]/submit`.
5. **Success Screen:** Displays official `ticketNo`, title, location, `SUBMITTED` status, submission timestamp, real `SLA_DEFAULTS` first-response target from `src/lib/sla.ts` (no fake repair dates), uploaded evidence thumbnails, and actions (`Track Report`, `Return to Dashboard`, `Create Another Report`).

---

## 3. Draft, Upload & Security Behavior

- **Drafts & Autosave:** Every meaningful edit, selection, step change, and photo upload persists to `ReportDraft` and `DraftAttachment` (`Saving…`, `Saved`, `Unsaved changes`, `Save failed — Retry`, plus **Save & Exit** to `/drafts`). Drafts remain strictly private (`userId === sessionUser.id`) and never enter `Report`, analytics, or SLA timers until submitted.
- **Uploads:** Files upload directly via signed `/api/v1/uploads/sign` URLs; ownership is enforced via `verifyStorageKeyOwner(user.id, key)`.
- **Duplicate Detection:** Debounced client checks + pre-submit server check via `POST /api/v1/reports/duplicates` warn on similar active issues without blocking legitimate reports or leaking private reporter details.

---

## 4. Accessibility & Verification Results

- **WCAG 2.2 AA & Mobile (320px+):**
  - Minimum 44px touch targets on primary wizard buttons, category cards, and sticky action bar.
  - Focus moves to each step heading (`stepHeadingRef.current?.focus()`) on step transitions; live save status uses `aria-live="polite"`; errors use `role="alert"`.
  - Honors `prefers-reduced-motion` and `.reduce-motion`.
- **Tests Executed:**
  - `npm run typecheck`: **Passed (0 errors)**.
  - `npm run test`: **Passed (19/19 suites, 136/136 tests)**, including `tests/unit/reporting-config.test.ts` (3 tests), `tests/api/drafts.test.ts` (7 tests), and `tests/unit/duplicate-detection.test.ts` (3 tests).
  - `npx next build --webpack`: **Passed (68/68 routes compiled, exit code 0)**.
- **Remaining Notes:**
  - ESLint (`npm run lint`) still has pre-existing `react-hooks/set-state-in-effect` errors in unrelated older admin/analytics files; Playwright browser E2E tests were not executed in this pass.
