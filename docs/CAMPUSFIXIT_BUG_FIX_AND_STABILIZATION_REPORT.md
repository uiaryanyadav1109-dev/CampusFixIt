# CampusFixIt — Bug Fix, Error Removal & System Stabilization Report

## 1. Summary

- **Before Fixes:** TypeScript failed with missing module/type errors after recent refactors; `npm run lint` had **105 problems (58 errors, 47 warnings)**; unauthenticated file uploads/overwrites were possible on `/api/v1/uploads/file`; `POST /api/v1/reports/[id]/media` had a cross-user storage key IDOR vulnerability; `ADMIN` users could mutate/comment/close reports outside their department; `STAFF` could list all campus reports via `GET /api/v1/reports`; `POST /api/v1/reports` lacked `db.$transaction()` atomicity; `/admin/reports` had a fake non-persisting **Verify** button, hardcoded departments, and broken UUID date sorting; `/staff/tasks` attempted `RESOLVED` transition *before* attaching the required `AFTER` photo; `/community/create` pushed fake storage keys on upload failure; and `ThemeToggle` wrote to the wrong `localStorage` key without persisting to `/api/v1/settings`.
- **After Fixes:** All identified **CRITICAL** and **HIGH** security, persistence, workflow, and core UI bugs have been fixed and verified with `npm run typecheck` (0 errors), `npm run test` (**24/24 test files, 164/164 tests passed**), and `npx next build --webpack` (exit code 0, 77/77 routes compiled). ESLint problems dropped from **105 (58 errors)** to **81 (41 errors)**.

---

## 2. Issues Found & Fixed

| Issue | Severity | Location | Root Cause | Fix Applied | Verification |
|---|---|---|---|---|---|
| Unauthenticated `POST`/`PUT` file upload & overwrite | **CRITICAL** | `src/app/api/v1/uploads/file/route.ts` | `handleUpload` omitted `withAuth()`, `verifyStorageKeyOwner()`, and overwrite checks | Wrapped with `withAuth()`, restricted to `reports/` & `community/`, enforced `verifyStorageKeyOwner()` & `409` on existing files | `tests/api/security-stabilization.test.ts` (401/403) |
| Cross-user media attachment IDOR & closed-report attachment | **CRITICAL** | `src/app/api/v1/reports/[id]/media/route.ts` | Accepted arbitrary `key` without owner check or report status check | Added `getSafeLocalPath()`, `verifyStorageKeyOwner()`, `CLOSED`/`REJECTED` check, `ADMIN` dept scope, `MAX_REPORT_IMAGES` cap | `tests/api/security-stabilization.test.ts` (403/400) |
| `ADMIN` department-scope bypass in `can()` & `workflow.ts` | **CRITICAL** | `src/lib/permissions.ts`, `src/server/workflow.ts` | `ADMIN` returned `true` without checking `resource.departmentId === departmentId` | Enforced `resource.departmentId === departmentId` across `status_update`, `upload_after`, `reopen`, `comment`, `close`; delegated `RESOLVED -> CLOSED` to `can()` | `tests/api/security-stabilization.test.ts`, `tests/unit/permissions.test.ts` |
| `STAFF` cross-department leak in `GET /api/v1/reports` | **CRITICAL** | `src/app/api/v1/reports/route.ts` | `STAFF` passed auth check without `assigneeId` filter | Scoped `STAFF` `GET` queries to `where.assigneeId = user.id` | `tests/api/security-stabilization.test.ts` |
| Fake "Verify" action, broken sort, hardcoded depts | **CRITICAL** | `src/app/(app)/admin/reports/page.tsx` | `handleVerify` updated React state only; `createdAt` sorted by `a.id`; departments hardcoded | Wired `handleVerify` to `PATCH /api/v1/reports/:id/status`, fixed `new Date(createdAt)` sort, fetched `/api/v1/departments`, added `ErrorState` & `overflow-x-auto` | `npm run typecheck`, `next build` |
| `ThemeToggle` wrong `localStorage` key & no DB sync | **CRITICAL** | `src/components/ThemeToggle.tsx` | Used `"campusfixit-theme"` instead of `"theme"`, omitted `PATCH /api/v1/settings`, synchronous `setState` in `useEffect` | Unified on `"theme"`, synced `PATCH /api/v1/settings`, migrated to `useSyncExternalStore` | `npm run typecheck`, `next build` |
| `GET /api/v1/uploads/file` authorization bypasses | **HIGH** | `src/app/api/v1/uploads/file/route.ts` | Used manual `auth()` without `isActive`; skipped checks on `community/` & missing `mediaRecord`; allowed dept-wide `STAFF` read | Switched to `withAuth()`, denied `STAFF` unless `assigneeId === user.id`, enforced `ADMIN` dept scope & `ACTIVE` `PostAttachment` check on `community/` | `tests/api/security-stabilization.test.ts`, `npm run typecheck` |
| Non-transactional `POST /api/v1/reports` & silent category creation | **HIGH** | `src/app/api/v1/reports/route.ts` | `mediaKeys` checked post-commit; missing `db.$transaction()`; unknown `categoryId` auto-created rows | Pre-validated `mediaKeys` & active category, wrapped writes in `db.$transaction()` | `npm run typecheck`, `npm run test` |
| `ADMIN` with `departmentId: null` global data leak | **HIGH** | `reports/route.ts`, `users/route.ts`, `analytics/route.ts` | `if (user.role === 'ADMIN' && user.departmentId)` skipped filter when `null` | Returned `Errors.forbidden()` when `ADMIN` lacks `departmentId` | `tests/api/security-stabilization.test.ts` |
| `Staff` task resolution attached `AFTER` photo *after* `RESOLVED` | **HIGH** | `src/app/(app)/staff/tasks/page.tsx` | `PATCH /status` (`RESOLVED`) ran before `POST /media` (`AFTER`) and ignored `!res.ok` | Attached `AFTER` photo *before* `PATCH /status` and threw on `!mediaRes.ok` | `npm run typecheck`, `next build` |
| Community post upload failure pushed fake keys | **HIGH** | `src/app/(app)/community/create/page.tsx` | `catch` pushed `community/${file.name}` and continued submission | Aborted submission with user-visible error on upload failure | `npm run typecheck`, `next build` |
| Unchecked `res.ok` in Community Feed & Detail actions | **HIGH** | `src/app/(app)/community/page.tsx`, `community/[id]/page.tsx` | Ignored `!res.ok` on feed fetch, likes, pin, lock, and official response | Added `res.ok` checks and user error toasts | `npm run typecheck`, `next build` |
| `OnboardingTour` `setState` in `useEffect` | **HIGH** | `src/components/OnboardingTour.tsx` | Synchronous `setOpen(true)` inside `useEffect` | Deferred with `setTimeout(..., 0)` + cleanup | `npm run typecheck`, `next build` |
| Path traversal missing `path.sep` guard | **MEDIUM** | `src/lib/storage.ts` | `startsWith(baseDir)` allowed sibling-prefix or empty key | Enforced `fullPath !== baseDir && fullPath.startsWith(baseDir + path.sep)` | `tests/api/security-stabilization.test.ts`, `tests/unit/storage.test.ts` |
| Cross-department staff assignment allowed | **MEDIUM** | `src/server/workflow.ts` | `targetUser` query omitted `departmentId` check | Checked `targetUser.departmentId === report.departmentId` for non-`SUPER_ADMIN` | `tests/unit/workflow-engine.test.ts` |
| Community like race condition (`P2002`) & `parentId`/status leaks | **MEDIUM** | `community/posts/[id]/{likes,comments,route}.ts` | Non-transactional like toggle; unvalidated `parentId`; `HIDDEN` posts readable by ID | Wrapped like toggle in `db.$transaction()` + `P2002` handling; verified `parentId` on active post; hid non-`ACTIVE` posts from non-admins | `npm run typecheck`, `next build` |

---

## 3. Security Findings
- Closed unauthenticated arbitrary file upload/overwrite (`POST`/`PUT /api/v1/uploads/file`), cross-user media key IDOR (`POST /api/v1/reports/[id]/media`), and path-prefix traversal edge cases (`src/lib/storage.ts`).
- Closed `ADMIN` cross-department privilege escalation in `can()`, `workflow.ts` (`RESOLVED -> CLOSED` and cross-department `STAFF` assignment), and `departmentId === null` fallthroughs in `reports`, `users`, and `analytics`.
- Closed `STAFF` cross-department report listing in `GET /api/v1/reports` and `GET /api/v1/uploads/file`.

---

## 4. Database & Persistence Findings
- `POST /api/v1/reports` now validates `mediaKeys` and category existence before any DB write and executes `Location` upsert, `Report`, `StatusHistory`, `ReportMedia`, and `AuditLog` inside a single `db.$transaction()`.
- `POST /api/v1/community/posts/[id]/likes` now toggles likes atomically in `db.$transaction()` and handles concurrent `P2002` constraint errors cleanly without falsely triggering development mock fallback.

---

## 5. Remaining Issues (Non-Critical)
1. **ESLint (`npm run lint`):** 81 problems remain (41 errors, 40 warnings) across unedited pre-existing files (`admin/analytics`, `admin/health`, `admin/moderation`, `admin/page.tsx`, `admin/settings`, `AppShell.tsx`, `CameraCaptureModal.tsx`, `CommandPalette.tsx`, `layout.tsx`), mostly `react-hooks/set-state-in-effect` and unused imports.
2. **Accessibility & UI Polish (Medium/Low):** Custom modals in `admin/page.tsx`, `admin/settings/page.tsx`, and `staff/tasks/page.tsx` would benefit from `role="dialog"` / `Escape` handling and `htmlFor`/`id` label pairing; `AppShell.tsx` dropdowns need click-outside dismissal; `middleware.ts` cookie-only edge check and `settings/page.tsx` unused `dateFormat`/`defaultDashboard` preferences remain documented for follow-up.
3. **E2E Suite:** `npm run test:e2e` (Playwright) was not executed during this pass.

---

## 6. Verification Results

| Check | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | **Passed** (0 errors) |
| Unit & API Integration | `npm run test` | **Passed** — **24/24 test files, 164/164 tests passed** |
| Production Build | `npx next build --webpack` | **Passed** — compiled cleanly, 77/77 routes generated |
| ESLint | `npm run lint` | **Failed (exit code 1)** — 81 problems (41 errors, 40 warnings; down from 105 / 58 errors) |
| Playwright E2E | `npm run test:e2e` | Not executed in this pass |

---

## 7. Files Changed
- Security & Backend: [storage.ts](file:///d:/CampusFixIt/src/lib/storage.ts), [uploads/file/route.ts](file:///d:/CampusFixIt/src/app/api/v1/uploads/file/route.ts), [reports/[id]/media/route.ts](file:///d:/CampusFixIt/src/app/api/v1/reports/[id]/media/route.ts), [permissions.ts](file:///d:/CampusFixIt/src/lib/permissions.ts), [workflow.ts](file:///d:/CampusFixIt/src/server/workflow.ts), [reports/route.ts](file:///d:/CampusFixIt/src/app/api/v1/reports/route.ts), [users/route.ts](file:///d:/CampusFixIt/src/app/api/v1/users/route.ts), [analytics/route.ts](file:///d:/CampusFixIt/src/app/api/v1/analytics/route.ts), [likes/route.ts](file:///d:/CampusFixIt/src/app/api/v1/community/posts/[id]/likes/route.ts), [comments/route.ts](file:///d:/CampusFixIt/src/app/api/v1/community/posts/[id]/comments/route.ts), [posts/[id]/route.ts](file:///d:/CampusFixIt/src/app/api/v1/community/posts/[id]/route.ts).
- Frontend & Components: [ThemeToggle.tsx](file:///d:/CampusFixIt/src/components/ThemeToggle.tsx), [OnboardingTour.tsx](file:///d:/CampusFixIt/src/components/OnboardingTour.tsx), [admin/reports/page.tsx](file:///d:/CampusFixIt/src/app/(app)/admin/reports/page.tsx), [staff/tasks/page.tsx](file:///d:/CampusFixIt/src/app/(app)/staff/tasks/page.tsx), [community/create/page.tsx](file:///d:/CampusFixIt/src/app/(app)/community/create/page.tsx), [community/page.tsx](file:///d:/CampusFixIt/src/app/(app)/community/page.tsx), [community/[id]/page.tsx](file:///d:/CampusFixIt/src/app/(app)/community/[id]/page.tsx).
- Tests: [security-stabilization.test.ts](file:///d:/CampusFixIt/tests/api/security-stabilization.test.ts).

---

## 8. Final Status

**READY WITH MINOR ISSUES**

All discovered **CRITICAL** and **HIGH** security, persistence, workflow, and core UI bugs are resolved and verified via TypeScript, 164 unit/API tests, and the Next.js production build. Remaining pre-existing ESLint issues in untouched admin/shell files and Playwright E2E execution are documented above.
