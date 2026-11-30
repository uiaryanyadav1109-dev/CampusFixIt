# CampusFixIt — Authentication System Audit

**Audit Date:** November 30, 2026  
**Stage:** Stage 1 — Complete Authentication & Security Audit  

---

## 1. Existing Authentication Architecture

- **Framework:** NextAuth v5 (`next-auth`) with `PrismaAdapter(db)` in `src/lib/auth.ts`.
- **Session Strategy:** JWT (`maxAge: 8 * 60 * 60` = 8 hours), `trustHost: true`.
- **Password Hashing:** `scrypt` with random 16-byte salt and `timingSafeEqual` verification in `src/lib/password.ts`.
- **Providers Configured:**
  - `Credentials` (`emailOrCampusId` + `password`)
  - Conditional `Google` (`env.AUTH_GOOGLE_ID` & `env.AUTH_GOOGLE_SECRET`)
  - Conditional `MicrosoftEntraID` (`env.AUTH_MICROSOFT_ENTRA_ID_ID` & `env.AUTH_MICROSOFT_ENTRA_ID_SECRET`)
- **Domain Policy:** `isAllowedCampusEmail(email)` enforces `env.ALLOWED_EMAIL_DOMAIN` (`@college.edu`).
- **Database Models (`prisma/schema.prisma`):** `User` (`passwordHash`, `emailVerified`, `role`, `isActive`, `campusId`, `departmentId`), `Account`, `Session`, `VerificationToken`, `AuditLog`.
- **Route Protection:** `src/middleware.ts` checks session cookies on protected paths; `AdminLayout` & `StaffLayout` enforce server-side roles; API routes use `withAuth()` + `can()` from `src/lib/permissions.ts`.

---

## 2. Critical Security & Functional Findings

| # | Severity | Area | Finding | Required Fix |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **CRITICAL** | `src/lib/auth.ts` | `DEMO_ACCOUNTS` bypasses DB password verification in **all environments** (including production) and accepts any password `>= 8` chars (`password.length >= 8`) for privileged `ADMIN` and `SUPER_ADMIN` demo accounts. | Restrict demo login strictly to `env.DEMO_MODE === true && env.NODE_ENV !== 'production'` and exact `DemoPass2026!` match (or remove bypass in prod). |
| 2 | **HIGH** | `src/lib/rate-limit.ts` | File is empty (`export {}`). Auth endpoints (`/register`, `/forgot-password`, `/reset-password`, `/verify-email`) have **no rate limiting** or brute-force protection. | Implement sliding-window rate limiter in `src/lib/rate-limit.ts` and enforce on all auth endpoints. |
| 3 | **HIGH** | Token Storage | `register/route.ts` and `forgot-password/route.ts` store **plaintext** tokens in `VerificationToken.token` and share the `identifier` namespace (`normalizedEmail`), risking token confusion and DB leak exposure. | Hash tokens with SHA-256 before storing in `VerificationToken.token`, and namespace identifiers (`verify:<email>` vs `reset:<email>`). |
| 4 | **HIGH** | Email Verification | No `/verify-email` page or `/api/v1/auth/verify-email` / `/api/v1/auth/resend-verification` endpoints exist. Users remain `emailVerified: null` forever. | Implement token verification, resend endpoint with rate limiting, and `/verify-email` page. Enforce verification status cleanly. |
| 5 | **MEDIUM** | Email Dispatch | `forgot-password/route.ts` and `register/route.ts` do **not** dispatch real emails via `src/lib/email/index.ts`. | Add dedicated auth email templates (`auth_verify_email`, `auth_password_reset`, `auth_password_changed`) and send via Resend when configured (or log safely in dev without pretending). |
| 6 | **MEDIUM** | Auth Routes & UX | Dedicated routes `/signup`, `/forgot-password`, `/reset-password`, `/verify-email` do not exist; everything is embedded in `/login`. | Create dedicated, consistent pages for `/login`, `/signup`, `/forgot-password`, `/reset-password`, and `/verify-email`, plus a server-checked OAuth provider list so unconfigured providers are never shown. |
| 7 | **MEDIUM** | Redirect Safety | `/login` needs strict open-redirect protection (reject `//`, external URLs) and deterministic role-based default redirects (`/dashboard`, `/staff/dashboard`, `/admin`). | Add `sanitizeCallbackUrl()` helper and server/session-aligned role redirect. |
| 8 | **MEDIUM** | Audit Logging | Auth events (registration, verification, password reset, failed logins) are not recorded in `AuditLog`. | Log security-relevant auth events to `AuditLog` without ever logging passwords, tokens, or secrets. |

---

## 3. Staged Remediation Plan

1. **Stage 1 (Complete):** Authentication audit (`docs/AUTHENTICATION_AUDIT.md`).
2. **Stage 2 & 3:** Harden `src/lib/rate-limit.ts`, `src/lib/auth.ts` (fix `DEMO_ACCOUNTS` guard, expose configured OAuth providers), `src/schemas/auth.ts`, and `src/lib/auth-tokens.ts` (SHA-256 hashed, namespaced tokens).
3. **Stage 4 & 5:** Upgrade `/api/v1/auth/register`, `/api/v1/auth/forgot-password`, `/api/v1/auth/reset-password`, and create `/api/v1/auth/verify-email` & `/api/v1/auth/resend-verification` + auth email templates.
4. **Stage 6 & 7:** Build/redesign dedicated pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email` with consistent CampusFixIt forest-green design, accessible validation, password strength meter, and real OAuth visibility.
5. **Stage 8 & 9:** Verify session cookies, logout, protected routes, account settings, and security headers (`next.config.ts`).
6. **Stage 10:** Write & run comprehensive unit/API tests + Playwright E2E auth tests, then document in `docs/AUTHENTICATION_IMPLEMENTATION_REPORT.md`.
