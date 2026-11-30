# KNOWN ISSUES & PILOT CONSTRAINTS — CAMPUSFIXIT

**Last Updated:** November 30, 2026

The following items are documented limitations, deliberate architectural trade-offs, and backlog enhancements that do not block the controlled pilot release.

---

## 1. Operating System & Local Development
- **Windows Junction Points with Turbopack:**
  - *Observation:* On Windows machines, Turbopack dev mode can occasionally encounter `failed to create junction point (os error 5)` when hot-reloading native binaries.
  - *Mitigation:* `npx next build --webpack` compiles and packages cleanly with 100% stability. Production deployment on Linux/Vercel is unaffected.

---

## 2. Platform Constraints & Quotas
- **Neon PostgreSQL Free Tier Limits:**
  - The Neon free plan provides 0.5 GiB storage and 0.25 vCPU compute that automatically suspends when idle for 5 minutes.
  - *Impact during pilot:* Initial request after a long pause may take 1–2 seconds to wake up the database.
- **S3 Upload Expirations:**
  - Presigned upload URLs expire after 5 minutes (300 seconds). Users should submit uploads within this window; if a connection is stalled for >5 minutes, re-uploading the photo refreshes the ticket.

---

## 3. Backlog for v1.1 Release
- QR code sticker printing per physical room (`Location.qrToken` is provisioned and ready in the schema).
- Real-time SLA escalation warning emails when tickets are within 4 hours of target resolution.
- Reporter satisfaction rating modal after ticket closure.
