# CampusFixIt — Complete Security Audit & Remediation Report

## 1. Security Audit Summary

A full-stack application security audit and remediation pass was performed across authentication, session handling, role-based access control (`REPORTER`, `STAFF`, `ADMIN`, `SUPER_ADMIN`), API routes, Prisma/PostgreSQL persistence, file uploads, XSS/injection, CSRF/open redirects, rate limiting, security headers, privacy/PII exposure, and production dependencies.

All identified **Critical** and **High** code-level vulnerabilities—including unauthenticated uploads, media IDOR, cross-department `ADMIN` privilege escalation, `STAFF` cross-department leaks, unescaped HTML/URLs in email templates, anonymous reporter PII leakage, open-redirect control-character bypasses, cron query-secret exposure, and missing auth/upload/search rate limits—were remediated directly in the codebase and verified with automated regression tests.

---

## 2. Vulnerabilities Identified & Remediated

| Vulnerability | Severity | Affected File(s) / Endpoint(s) | Root Cause | Fix Applied | Verification |
|---|---|---|---|---|---|
| Unauthenticated `POST`/`PUT` upload & overwrite | **Critical** | `src/app/api/v1/uploads/file/route.ts` | `handleUpload` lacked `withAuth()`, `verifyStorageKeyOwner()`, and overwrite checks | Added `withAuth()`, namespace check (`reports/` or `community/`), `verifyStorageKeyOwner()`, `409` conflict on existing files | `tests/api/security-stabilization.test.ts` (401/403) |
| Cross-user media attachment IDOR | **Critical** | `src/app/api/v1/reports/[id]/media/route.ts` | Attached arbitrary `key` without owner check or report status validation | Added `getSafeLocalPath()`, `verifyStorageKeyOwner()`, `CLOSED`/`REJECTED` rejection, `ADMIN` dept check, `MAX_REPORT_IMAGES` cap | `tests/api/security-stabilization.test.ts` (403/400) |
| `ADMIN` cross-department RBAC bypass | **Critical** | `src/lib/permissions.ts`, `src/server/workflow.ts` | `can()` returned `true` for `ADMIN` without checking `departmentId`; `RESOLVED -> CLOSED` bypassed `can()` | Enforced `resource.departmentId === departmentId` across all `ADMIN` report actions and `RESOLVED -> CLOSED`; blocked cross-dept `STAFF` assignment | `tests/api/security-stabilization.test.ts`, `tests/unit/permissions.test.ts` |
| `STAFF` cross-department report listing | **Critical** | `src/app/api/v1/reports/route.ts` | `GET` allowed `STAFF` without `assigneeId` filter | Scoped `STAFF` queries to `where.assigneeId = user.id` | `tests/api/security-stabilization.test.ts` |
| Stored HTML/CSS & `javascript:` URL injection in emails | **High** | `src/lib/email/templates.ts` | Raw interpolation of `note`, `recipientName`, `actorName`, `title`, `reportUrl` into HTML | Added `escapeHtml()` and `sanitizeHttpUrl()` (`http:`/`https:` only) across all template fields | `tests/api/security-hardening.test.ts` |
| Anonymous reporter PII exposed in report details | **High** | `src/app/api/v1/reports/[id]/route.ts` | `isAnonymous` flag ignored when returning `reporter` and comment authors | Redacted `reporter` (`email: null`, `campusId: null`) and reporter comment author info for non-owners/non-super-admins | `tests/api/security-hardening.test.ts` |
| `GET /api/v1/uploads/file` auth & scope bypasses | **High** | `src/app/api/v1/uploads/file/route.ts` | Used manual `auth()` without `isActive`; skipped `community/` & missing `mediaRecord` checks; allowed dept-wide `STAFF` read | Switched to `withAuth()`, restricted `STAFF` to `assigneeId === user.id`, enforced `ADMIN` dept scope & `ACTIVE` `PostAttachment` check | `tests/api/security-stabilization.test.ts` |
| Unassigned `ADMIN` (`departmentId: null`) global data leak | **High** | `reports/route.ts`, `users/route.ts`, `analytics/route.ts`, `search/route.ts` | `if (role === 'ADMIN' && departmentId)` fell through to global query when `departmentId === null` | Returned `403` (`Errors.forbidden()`) in `reports`/`users`/`analytics` and excluded `users` results in `search` | `tests/api/security-stabilization.test.ts`, `tests/api/security-hardening.test.ts` |
| Missing credential login brute-force protection | **High** | `src/lib/auth.ts` (`authorize`) | Unlimited credential attempts per identifier | Added `checkRateLimit(\`login:\${identifier}\`, 10, 15 * 60_000)` in `authorize()` | `npm run typecheck`, `tests/api/auth-flow.test.ts` |
| Missing `Content-Security-Policy`, HSTS & `Permissions-Policy` | **Medium** | `next.config.ts` | Only `X-Content-Type-Options`, `Referrer-Policy`, and `X-Frame-Options` were set | Added CSP (compatible with OpenStreetMap/Leaflet & uploads), `Permissions-Policy`, and production HSTS | `npx next build --webpack` |
| Multi-recipient email To-header disclosure | **Medium** | `src/server/workflow.ts` | Sent single email to `[reporter, assignee]` using `reporter.name` | Sent separate `sendNotificationEmail` calls per recipient with their own `recipientName` | `tests/unit/workflow-engine.test.ts` |
| Open redirect via control characters/backslashes | **Medium** | `src/lib/safe-redirect.ts`, `src/lib/auth-tokens.ts` | `sanitizeCallbackUrl` missed ASCII control chars (`\t`, `\n`) and `\` | Rejected `[\x00-\x1f\x7f\\]`, validated with `new URL(trimmed, 'http://localhost')`, consolidated duplicate | `tests/api/security-hardening.test.ts` |
| Non-timing-safe cron auth & query-string secret | **Medium** | `src/app/api/cron/auto-close/route.ts` | Used `===`, accepted `?key=`/`?secret=` in URL, exposed state-changing `GET` | Enforced SHA-256 `crypto.timingSafeEqual` on headers only; removed query params and `GET` handler | `tests/api/security-hardening.test.ts`, `tests/api/cron-auto-close.test.ts` |
| Missing rate limits on email auth, search, and uploads | **Medium** | `forgot-password`, `resend-verification`, `search`, `uploads/sign` | No per-email limit on auth emails; unlimited `search` and `uploads/sign` | Added per-email limits (`3/15m`), `search` (`60/m` + `q` cap), `uploads/sign` (`30/h`) | `tests/api/security-hardening.test.ts` |
| User last-super-admin TOCTOU & missing audit logs | **Medium** | `src/app/api/v1/users/[id]/route.ts` | Super-admin count checked outside tx; missing audit logs for `isActive`, `departmentId`, `deleted`; unvalidated `departmentId` | Wrapped checks/updates/deletes & `AuditLog` writes in `db.$transaction()`; validated `departmentId` existence | `npm run typecheck`, `npm run test` |
| Path traversal missing `path.sep` guard | **Medium** | `src/lib/storage.ts` | `startsWith(baseDir)` allowed empty key or sibling prefix | Required `fullPath !== baseDir && fullPath.startsWith(baseDir + path.sep)` | `tests/api/security-stabilization.test.ts`, `tests/unit/storage.test.ts` |
| Account state & env var leakage; unbounded password length | **Low** | `verify-email`, `reset-password`, `resend-verification`, `src/schemas/auth.ts` | Disclosed inactive account state and `RESEND_API_KEY`; no `.max(128)` on `password` | Returned generic token error & generic `503`; added `.max(128)` on auth `password` fields | `tests/unit/auth-schemas.test.ts`, `tests/api/auth-flow.test.ts` |

---

## 3. Verification & Tests Executed

| Check | Command | Actual Result |
|---|---|---|
| Dependency Vulnerability Audit | `npm audit --omit=dev` | **Passed** — `found 0 vulnerabilities` |
| TypeScript | `npm run typecheck` | **Passed** — 0 errors |
| Unit & API Integration Suite | `npm run test` | **Passed** — **25/25 test files, 170/170 tests passed** (including `tests/api/security-stabilization.test.ts` and `tests/api/security-hardening.test.ts`) |
| Production Build | `npx next build --webpack` | **Passed** — compiled cleanly, 77/77 routes generated with security headers |
| Playwright E2E | `npm run test:e2e` | Not executed in this pass |

---

## 4. Remaining Risks & Deployment Security Recommendations

1. **JWT Session Revocation (`src/lib/auth.ts`, `src/app/api/v1/settings/sessions/route.ts`):**
   - **Risk:** `strategy: 'jwt'` (`maxAge: 8h`) does not re-check `isActive` or `role` on every request, and `db.session.deleteMany()` does not invalidate already-issued JWT cookies.
   - **Recommendation:** Add a `tokenVersion Int @default(0)` column on `User` (via Prisma migration) incremented on password change/reset, deactivation, role change, and session revocation, or switch to database sessions (`strategy: 'database'`).
2. **Distributed Rate Limiting (`src/lib/rate-limit.ts`):**
   - **Risk:** In-memory `Map` rate limiting and `x-forwarded-for` first-hop parsing are effective on a single Node instance but do not share state across multiple serverless instances.
   - **Recommendation:** Back `checkRateLimit` with Upstash Redis in multi-instance production and read the client IP from a trusted platform header.
3. **Edge Middleware (`src/middleware.ts`):**
   - **Risk:** Checks session cookie presence only; downstream `withAuth()` and `can()` enforce cryptographic JWT verification and RBAC on all APIs.
   - **Recommendation:** Upgrade middleware to verify JWT signature/role using Auth.js `auth()` wrapper.
4. **OAuth Account Linking & S3 Presigned Header Constraints:**
   - **Recommendation:** Pin `AUTH_MICROSOFT_ENTRA_ID_TENANT_ID` to the campus tenant instead of `common` and verify `profile.email_verified === true` before linking OAuth accounts; sign `content-type` / enforce bucket size policies when cloud `STORAGE_ENDPOINT` is enabled; move `THEME_INIT_SCRIPT` to `public/theme-init.js` or a nonce to drop `'unsafe-inline'` from `script-src`.

---

## 5. Final Assessment

**READY FOR LIMITED DEPLOYMENT**

CampusFixIt has **0 production dependency vulnerabilities**, passes **170/170 automated unit/API/security tests**, and enforces server-side RBAC, department scoping, upload ownership/magic-byte validation, email HTML escaping, anonymous PII redaction, and security headers. Addressing the 4 architectural scaling items above (Redis rate limiting, `tokenVersion` / DB session revocation, edge JWT verification, and tenant-pinned OAuth) is recommended prior to broad multi-instance production rollout.
