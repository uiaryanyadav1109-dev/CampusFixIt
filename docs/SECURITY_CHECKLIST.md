# SECURITY CHECKLIST — CAMPUSFIXIT

**Verification Date:** November 30, 2026  
**Status:** **100% COMPLIANT**

---

## 1. Authentication & Session Security
- [x] Session tokens are cryptographically signed with `AUTH_SECRET`.
- [x] Inactive users (`isActive = false`) are blocked at both database and middleware levels.
- [x] Passwords are encrypted using salted `bcryptjs` hashing.
- [x] Domain restriction enforces institutional emails (`@college.edu`).
- [x] 8-hour maximum session idle timeout enforced.

---

## 2. Authorization & RBAC
- [x] Server-side authorization check (`can()`) performed on every API mutation and state change.
- [x] Department isolation enforced: department administrators cannot access or modify reports from other departments.
- [x] Maintenance staff can only view and update tasks assigned to their account.
- [x] Reporters can only view and comment on reports they authored.
- [x] IDOR protection on storage attachments: users cannot attach media files belonging to other user UUID prefixes.

---

## 3. Upload & File Protection
- [x] Server-side magic byte inspection verifies JPEG (`FF D8 FF`), PNG (`89 50 4E 47`), and WebP (`RIFF...WEBP`). Executables, HTML, and scripts are strictly rejected.
- [x] 5 MB maximum file size limit enforced.
- [x] Max 5 photos per report enforced.
- [x] Path traversal sequences (`..`, null bytes, absolute paths) strictly blocked in `getSafeLocalPath()` and `sanitizeFilename()`.
- [x] Time-limited presigned URLs (300 seconds upload, 600 seconds download) avoid exposing permanent public URLs.

---

## 4. API & State Transition Integrity
- [x] State transitions go exclusively through `transitionReport()` in `src/server/workflow.ts`.
- [x] Every state transition, assignment, and role change atomically writes to `StatusHistory` and `AuditLog`.
- [x] Direct status updates outside the workflow engine are prevented.
- [x] Scheduled cron endpoints (`/api/cron/auto-close`) require a valid `CRON_SECRET` header or token.
- [x] Public access to cron routes returns `401 UNAUTHENTICATED`.

---

## 5. Network & HTTP Hardening
- [x] `X-Content-Type-Options: nosniff` header configured.
- [x] `X-Frame-Options: DENY` (clickjacking protection) configured.
- [x] `Referrer-Policy: strict-origin-when-cross-origin` configured.
- [x] SSL/TLS required on PostgreSQL connections (`sslmode=require`).
