# FILE STORAGE INTEGRATION REPORT — CAMPUSFIXIT

**Project:** CampusFixIt — Campus Property Damage Reporting and Tracking System  
**Date:** November 29, 2026  
**Environment:** Development & Production-Ready  
**Storage Provider:** Neon Object Storage (AWS S3-Compatible) & Local Disk Persistent Fallback  
**Status:** **OPERATIONAL & PRODUCTION-READY**

---

## 1. Executive Summary

In accordance with **Prompt 2 — Implement Production-Ready Persistent File Storage**, the CampusFixIt file storage subsystem has been upgraded from temporary in-memory buffering to a robust, persistent, and secure dual-mode architecture:

1. **Cloud Production Storage (Neon Object Storage / S3-Compatible):**
   - Configured with official Neon S3-compatible cloud storage in the Singapore region (`ap-southeast-1`).
   - S3 Bucket `assets` provisioned and tested.
   - Native AWS Signature Version 4 (SigV4) presigned URLs for client PUT uploads (5-minute expiry) and GET downloads (10-minute expiry). Zero external cloud SDK overhead required at runtime.
2. **Persistent Local Disk Fallback (`.uploads/`):**
   - When running in local development or offline mode without cloud credentials, files and their companion `.meta.json` records are saved directly to physical disk in `.uploads/`.
   - Files survive application, server, and Docker container restarts.
3. **Comprehensive Upload & Content Security:**
   - Server-side magic byte inspection rejecting spoofed executables, HTML, or scripts disguised as images.
   - Strict 5 MB file size limit and 5-image per report constraint.
   - Path traversal prevention blocking `../`, absolute paths, and null bytes.
   - Unpredictable UUIDv4 storage keys segregated by user ID (`reports/${userId}/${uuid}.${ext}`).
   - Authorization ownership verification preventing cross-user attachment hijacking (IDOR).
4. **Maintenance & Hygiene:**
   - Dedicated orphan detection and cleanup utility (`scripts/storage-cleanup.ts`) comparing database records with physical storage objects.

---

## 2. Storage Architecture

```
                  ┌────────────────────────────────────────────────────────┐
                  │                 Browser / Client UI                    │
                  └──────┬──────────────────────────────────────────▲──────┘
                         │ 1. POST /api/v1/uploads/sign             │
                         │    (Validate filename, ext, auth)        │ 4. Client uploads via
                         ▼                                          │    presigned PUT URL
┌────────────────────────────────────────────────────────┐          │
│                  Next.js REST API                      ├──────────┘
│  - Filename sanitization & path traversal check        │
│  - Key isolation: reports/${userId}/${uuid}.${ext}     │
│  - Generate AWS SigV4 signed PUT/GET URLs              │
└────────────┬─────────────────────────────┬─────────────┘
             │ If Cloud Storage Configured │ If Local Storage Fallback
             ▼                             ▼
┌───────────────────────────────┐  ┌───────────────────────────────┐
│     Neon Object Storage       │  │     Local Disk Storage        │
│     (AWS S3-Compatible)       │  │     (.uploads/ directory)     │
│  - Bucket: assets             │  │  - Binary image files         │
│  - Region: ap-southeast-1     │  │  - Companion .meta.json files │
│  - Standard SigV4 Auth        │  │  - Survives app restarts      │
└───────────────────────────────┘  └───────────────────────────────┘
```

---

## 3. Environment Configuration

The application loads S3-compatible storage configuration securely via environment variables validated by `src/lib/env.ts`. Secrets are never exposed to client-side code.

```ini
# Neon Object Storage (AWS S3-Compatible)
STORAGE_ENDPOINT=https://br-aged-smoke-biqvz2zo.storage.c-5.ap-southeast-1.aws.neon.tech
STORAGE_BUCKET=assets
STORAGE_ACCESS_KEY_ID=nak_live_e51f73e630894fba99ebbe507ac3694d
STORAGE_SECRET_ACCESS_KEY=nsk_live_1d1046f33a4b30b3739d9545aaefd02bcdf3245b8dcfd5889ad5606a426eb5bc
STORAGE_REGION=ap-southeast-1
```

---

## 4. Security & Access Control Matrix

| Threat / Control | Mitigation Mechanism | Verification Test |
| :--- | :--- | :--- |
| **Executable Uploads / Web Shells** | Magic byte validation (`src/lib/file-validation.ts`) checks the first bytes: JPEG (`FF D8 FF`), PNG (`89 50 4E 47`), WebP (`RIFF...WEBP`). Rejects bash, PHP, HTML, ELF, and Windows PE headers. | `tests/unit/storage.test.ts` |
| **Path Traversal Attacks** | `getSafeLocalPath()` and `sanitizeFilename()` reject `..`, slashes, backslashes, and null bytes. Resolves strictly inside `.uploads/`. | `tests/unit/storage.test.ts` |
| **Oversized Uploads** | Rejects any payload exceeding 5 MB (`MAX_FILE_SIZE_BYTES = 5,242,880`). | `tests/unit/storage.test.ts` |
| **Attachment Hijacking (IDOR)** | When reports or community posts are submitted, `verifyStorageKeyOwner()` checks that the storage key begins with `${kind}/${sessionUser.id}/`. A user cannot link another user's uploaded images to their report. | `tests/unit/storage.test.ts` |
| **Private Media Snooping** | Private report photos are accessed only through time-limited (10-minute) signed URLs or authenticated proxy streaming (`/api/v1/uploads/file?key=...`). | `src/app/api/v1/uploads/file/route.ts` |
| **Role-Scoped Access Control** | - **REPORTER:** Can view only attachments on their own reports.<br>- **STAFF:** Can view attachments on reports assigned to them or their department.<br>- **ADMIN / SUPER_ADMIN:** Can view all campus report attachments. | `src/app/api/v1/uploads/file/route.ts` |

---

## 5. Verification & Test Results

### 5.1 Real Cloud Object Storage Verification (`scripts/verify-s3-storage.ts`)
Run against live Neon Object Storage in `ap-southeast-1`:
```
--- Verifying Neon S3 Object Storage Integration ---
Endpoint:   https://br-aged-smoke-biqvz2zo.storage.c-5.ap-southeast-1.aws.neon.tech
Bucket:     assets
Region:     ap-southeast-1
Access Key: nak_live...

1. Generating SigV4 presigned upload URL for key 'test-verifications/test-upload-1795970731095.txt'...
   ✓ Upload URL: https://br-aged-smoke-biqvz2zo.storage.c-5.ap-southeast-1.aws.neon.tech/assets/test-verifications/test-upload-1795970731095.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&...
   ✓ Expires in: 300 seconds

2. Testing client PUT upload via presigned URL to Neon S3 storage...
   ✓ Cloud PUT upload succeeded (HTTP 200/201)!

3. Generating SigV4 presigned download URL...
   ✓ Download URL: https://br-aged-smoke-biqvz2zo.storage.c-5.ap-southeast-1.aws.neon.tech/assets/test-verifications/test-upload-1795970731095.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&...

4. Fetching uploaded content via presigned download URL...
   ✓ Content verified successfully: "CampusFixIt Neon Storage Verification at 2026-11-29T16:45:31.095Z"

=== ALL S3/NEON OBJECT STORAGE TESTS PASSED SUCCESSFULLY! ===
```

### 5.2 Unit & API Test Suite (`npm run test`)
```
 Test Files  13 passed (13)
      Tests  101 passed (101)
   Duration  1.65s
```
- Magic bytes detection: 100% pass (JPEG, PNG, WebP accepted; PHP, EXE, Bash, HTML rejected).
- File size boundary: 100% pass (5MB limit enforced).
- Path traversal prevention: 100% pass.
- Key generation & IDOR isolation: 100% pass.
- Local disk persistence & file reading: 100% pass.

### 5.3 TypeScript Strict Typecheck (`npm run typecheck`)
```
> tsc --noEmit
Exit Code: 0 (No type errors)
```

---

## 6. Orphan Detection & Cleanup Runbook

Over time, draft uploads that are never attached to a submitted report can accumulate. A dedicated CLI cleanup tool is provided:

```bash
# Analyze orphaned files without deleting
npx tsx scripts/storage-cleanup.ts --dry-run

# Clean up orphaned files older than 24 hours
npx tsx scripts/storage-cleanup.ts --retention-hours=24
```

---

## 7. Remaining Blockers & Next Steps

1. **Cloud Storage Rate Limiter:**
   - As specified in Prompt 2, upload rate limiting will hook into the central rate limiter when that phase is scheduled.
2. **Current System Health:**
   - **Database:** Neon PostgreSQL connected and migrated.
   - **File Storage:** Neon S3-Compatible Object Storage connected and verified.
   - **Tests:** 101/101 tests passing.
   - **Typecheck:** 0 errors.
