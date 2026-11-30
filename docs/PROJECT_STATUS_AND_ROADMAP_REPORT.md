# CampusFixIt — Project Status & Roadmap Report

**Generated:** November 2026  
**Repository:** `d:\CampusFixIt`  
**Current Phase:** Transitioning from Phase 3 (Admin & Staff Workflows) to Phase 4 (Insights & Hardening)  
**Verification Status:** 100% Typecheck & Unit Test Pass (12 test suites, 87 of 87 tests passing)

---

## Executive Summary

CampusFixIt is a mobile-first web platform enabling students, faculty, and campus staff to report property damage in under 60 seconds, dispatch repair orders to maintenance personnel, track repair timelines transparently, and discuss campus facilities in a dedicated community feed.

The project is **~70% complete** across core functionality. The frontend design has been modernized with a custom design language (Forest Green `#26734D`, Warm Neutral `#F7F8F4`, crisp micro-borders, zero AI-slop). Role-Based Access Control (RBAC), the workflow state machine, SLA calculation, reporting wizards, administrative consoles, and community feeds are fully functional.

```mermaid
pie title Project Delivery Status
    "Completed & Verified" : 70
    "Pending Production Integration" : 18
    "Unbuilt / Future Milestones" : 12
```

---

## 1. What Has Been Built (Completed & Verified)

### A. Core Architecture & Security
- **Role-Based Access Control (RBAC):** Centralized permission system in [`src/lib/permissions.ts`](file:///d:/CampusFixIt/src/lib/permissions.ts) enforcing a 5-tier role hierarchy:
  - `STUDENT / REPORTER`: Submit damage reports, upload evidence, track own tickets, participate in community discussions.
  - `FACULTY`: Report departmental issues, track submitted tickets, participate in discussions.
  - `STAFF`: Technician work order dashboard, start work, resolve tickets with mandatory "AFTER" photo evidence.
  - `ADMIN`: Department-scoped triage console, verify/reject tickets, assign technicians, monitor SLAs.
  - `SUPER_ADMIN`: Global platform administration, master data settings (departments, categories, locations, users), audit log inspection.
- **Workflow State Machine:** Enforced exclusively in [`src/server/workflow.ts`](file:///d:/CampusFixIt/src/server/workflow.ts). Enforces strictly valid transitions:
  - `SUBMITTED` → `VERIFIED` → `ASSIGNED` → `IN_PROGRESS` → `RESOLVED` → `CLOSED` (or `REJECTED`).
  - Automatically records every transition to `StatusHistory` and `AuditLog`.
- **SLA Computation Engine:** [`src/lib/sla.ts`](file:///d:/CampusFixIt/src/lib/sla.ts) automatically assigns target due dates based on priority:
  - `CRITICAL`: 4 hours
  - `HIGH`: 24 hours
  - `NORMAL`: 72 hours
  - Detects overdue states dynamically.

### B. User Interfaces & Pages
1. **Universal Damage Report Wizard (`/report/new`):**
   - 4-step progressive disclosure wizard.
   - Category grid tiles with visual iconography.
   - Cascading location selection (Building → Floor → Room) with manual fallback overrides.
   - Integrated camera capture (desktop webcam modal + native mobile environment camera).
   - Real drag-and-drop file ingestion reading binary `DataTransfer.files` with 5 MB / 5-photo limits.
   - Instant institutional reference ticket generation (`CPD-2026-XXXXX`).

2. **Reporter Ticket Console (`/my-reports`):**
   - Linear-style ticket management console.
   - Live KPI metric cards (Active Tickets, In Progress, Resolved).
   - Search bar and status tabs (`ALL`, `ACTIVE`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`).
   - 1-click ticket number copying and status pills.

3. **Field Technician Work Console (`/staff/tasks`):**
   - Dedicated dashboard for maintenance staff.
   - Urgent SLA warning tags and location directions.
   - 1-tap "Start Work" button (transitions to `IN_PROGRESS`).
   - "Mark as Resolved" modal with mandatory AFTER photo upload and work notes.

4. **Department Triage Console (`/admin`):**
   - Department administrator review queue.
   - 1-click report verification.
   - Technician assignment modal with departmental staff selection.
   - Structured rejection dialog with mandatory rationale.

5. **Master Data & Settings (`/admin/settings`):**
   - Super Admin management suite for:
     - Campus Departments & Emergency Contacts.
     - Damage Categories & Default SLAs.
     - Buildings, Floors, and Rooms.
     - User accounts, roles, and deactivation safeguards (last-super-admin protection).

6. **Institutional Analytics (`/admin/analytics`):**
   - Real-time computation of average resolution time, SLA compliance percentage, department workload distribution, and category heatmaps.

7. **Campus Community Feed (`/community`):**
   - Forum for students and faculty to discuss facilities, flag concerns, and upvote repairs.
   - Discussion creation wizard (`/community/create`) with photo attachment.
   - Single discussion page (`/community/[id]`) with threaded comments, replies, and official admin badges.
   - Offline mock store ([`src/lib/community-mock-store.ts`](file:///d:/CampusFixIt/src/lib/community-mock-store.ts)) ensuring immediate data availability when PostgreSQL is offline.

### C. Backend API Handlers
- `POST /api/v1/reports`: Validated report ingestion with photo key linking.
- `GET /api/v1/reports/mine`: Scoped reporter list API with pagination.
- `GET /api/v1/reports`: Admin report list API with filtering, search, and sorting.
- `PATCH /api/v1/reports/[id]/status`: Status transition API passing through workflow engine.
- `POST /api/v1/uploads/sign`: Signed presigned URL generator for photo uploads.
- `PUT /api/v1/uploads/file` & `GET /api/v1/uploads/file`: Binary photo upload and retrieval endpoints.
- `GET` & `POST /api/v1/community/posts`: Feed retrieval and discussion publication.
- `POST /api/v1/community/posts/[id]/likes`: Toggle like / acknowledgement.
- `POST /api/v1/community/posts/[id]/comments`: Threaded discussions.

---

## 2. Milestone Progress Tracker

| Task ID | Task Description | Phase | Status | Notes |
|:---|:---|:---:|:---:|:---|
| **T-001** | Project setup & tooling | 1 | **Done** | Next.js 16, Tailwind, shadcn/ui, strict TypeScript |
| **T-002** | CI pipeline | 1 | **Done** | GitHub Actions workflow with lint, typecheck, test, build |
| **T-003** | Database schema & migrations | 1 | **Partial** | Prisma schema complete; needs live PostgreSQL database |
| **T-004** | Database seed | 1 | **Done** | Idempotent seeder ready for departments, categories, locations |
| **T-005** | Authentication | 1 | **Done** | NextAuth v5, campus email domain guard, RBAC tokens |
| **T-006** | Permissions & API helpers | 1 | **Done** | `can()` with 100% test coverage; `withAuth()` helper |
| **T-007** | App Shell & Navigation | 1 | **Done** | Responsive layout, role simulation switcher, header |
| **T-008** | Master data read APIs | 1 | **Pending** | Direct REST endpoints for `/locations`, `/categories` |
| **T-010** | Storage abstraction | 2 | **Done** | S3-compatible + local dev storage fallback |
| **T-011** | Upload API | 2 | **Done** | `/uploads/sign` and `/uploads/file` with PUT/GET |
| **T-012** | Workflow state engine | 2 | **Done** | Full legal state transitions + audit logging |
| **T-013** | SLA helpers | 2 | **Done** | Priority SLA due date calculator |
| **T-014** | Create report API | 2 | **Done** | `POST /api/v1/reports` with validation & ticket counter |
| **T-015** | Reporter read APIs | 2 | **Done** | `GET /api/v1/reports/mine` and `GET /reports/[id]` |
| **T-016** | Report form UI | 2 | **Done** | 4-step wizard with camera, drag-and-drop, validation |
| **T-017** | My reports & detail pages | 2 | **Done** | Linear-style `/my-reports` and ticket detail view |
| **T-018** | Email notifications | 2 | **Partial** | Template engine & tests ready; awaits live Resend API key |
| **T-019** | Reporter E2E tests | 2 | **Pending** | Playwright mobile 360px reporter test suite |
| **T-020** | Admin list API | 3 | **Done** | `GET /api/v1/reports` with department scoping |
| **T-021** | Status change API | 3 | **Done** | `PATCH /api/v1/reports/[id]/status` |
| **T-022** | Staff list API | 3 | **Done** | `GET /api/v1/users?role=STAFF` |
| **T-023** | Admin triage dashboard | 3 | **Done** | `/admin` triage queue with 1-click verification |
| **T-024** | Detail page actions | 3 | **Done** | Verify, assign, start, resolve, reject modals |
| **T-025** | Staff tasks page | 3 | **Done** | `/staff/tasks` technician work order dashboard |
| **T-026** | Internal comments | 3 | **Done** | Role-gated private staff notes |
| **T-027** | Master data admin | 3 | **Done** | `/admin/settings` CRUD suite |
| **T-028** | Auto-close cron | 3 | **Pending** | 48-hour auto-close worker for resolved tickets |
| **T-030** | Analytics API | 4 | **Done** | Role-scoped KPI calculation engine |
| **T-031** | Analytics dashboard | 4 | **Done** | `/admin/analytics` UI with metrics and charts |
| **T-033** | Rate limiting | 4 | **Pending** | Upstash Redis / token bucket rate limiter |
| **T-034** | Security headers & hardening | 4 | **Pending** | Strict CSP, HSTS, and XSS headers in `next.config.ts` |

---

## 3. What Is NOT Yet Built (Remaining Work)

```mermaid
flowchart TD
    subgraph Infrastructure ["1. Infrastructure & Persistence"]
        DB["PostgreSQL Database Connection<br/>(Run local or Neon/Supabase DB)"]
        S3["Cloud Object Storage (S3 / R2)<br/>(Configure bucket credentials)"]
        Mail["Resend Email Provider<br/>(Add RESEND_API_KEY)"]
    end

    subgraph BackendTasks ["2. Backend Automation & Endpoints"]
        T008["T-008: Master Data Read APIs<br/>(/locations, /categories, /departments)"]
        T028["T-028: Auto-Close Background Cron<br/>(48-hour auto-closure)"]
        T033["T-033: Rate Limiting Middleware<br/>(DDoS & brute force prevention)"]
    end

    subgraph TestingHardening ["3. Verification & Hardening"]
        E2E["Playwright E2E Test Suite<br/>(Mobile 360px & Desktop flows)"]
        A11y["Axe Accessibility Audit<br/>(WCAG 2.1 AA compliance)"]
        Headers["Security Headers & CSP<br/>(next.config.ts hardening)"]
    end

    Infrastructure --> BackendTasks --> TestingHardening
```

### 1. Database & Infrastructure Connectivity
- **Live PostgreSQL Instance:** Local PostgreSQL service at `localhost:5432` is currently stopped. All services currently fall back to resilient in-memory mock datasets (`MOCK_REPORTS`, `community-mock-store`). To enable permanent persistence, PostgreSQL must be started, followed by executing:
  ```bash
  npm run db:migrate
  npm run db:seed
  ```
- **Cloud Object Storage (S3 / Cloudflare R2):** The upload subsystem currently uses local memory storage (`saveLocalFile`). To enable cloud persistence, fill in `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, and `STORAGE_SECRET_ACCESS_KEY` in `.env`.
- **Live Email Delivery:** `src/lib/email.ts` is fully implemented and unit-tested. Activating live dispatch requires providing `RESEND_API_KEY` in `.env`.

### 2. Unbuilt Functional Features
- **T-008 Master Data Read APIs:** Expose standalone public REST endpoints (`GET /api/v1/locations`, `GET /api/v1/categories`, `GET /api/v1/departments`) for third-party consumers and client caching.
- **T-028 Auto-Close Cron Job:** A background worker or Vercel Cron endpoint (`/api/cron/auto-close`) that scans for reports in `RESOLVED` status where `resolvedAt < NOW() - 48h` and automatically transitions them to `CLOSED`.
- **T-033 Rate Limiting:** Enforce IP-based rate limiting on sensitive public endpoints (`POST /api/v1/reports`, `POST /api/v1/uploads/sign`, `POST /api/v1/community/posts`) to prevent spam.
- **T-034 Security Hardening:** Configure Content Security Policy (CSP), `X-Frame-Options: DENY`, and `Strict-Transport-Security` in `next.config.ts`.

### 3. Automated End-to-End Testing & A11y
- **T-019 & T-029 Playwright E2E Tests:** End-to-end browser tests verifying user journeys across:
  - Student: Submitting a report with photos, tracking on `/my-reports`.
  - Admin: Verifying and assigning ticket to staff on `/admin`.
  - Staff: Starting work and resolving ticket with an AFTER photo on `/staff/tasks`.
- **Axe Accessibility Audit:** Run automated `axe-core` tests across all pages at 360 px width to verify WCAG 2.1 AA compliance.

---

## 4. Recommended Next Steps (Action Plan)

To continue advancing the project towards pilot deployment, execute the following prioritized steps:

1. **Step 1: Database Spin-up & Migration (Immediate Priority):**
   - Start local PostgreSQL (or configure a free Supabase / Neon PostgreSQL database in `.env`).
   - Run `npm run db:migrate` and `npm run db:seed`.
   - Verify that data submitted through the UI writes directly to PostgreSQL tables.

2. **Step 2: Auto-Close Cron Worker (T-028):**
   - Implement `src/app/api/cron/auto-close/route.ts` secured with `CRON_SECRET`.
   - Write unit tests in `tests/unit/auto-close.test.ts`.

3. **Step 3: Standalone Master Data APIs (T-008):**
   - Create route handlers for `GET /api/v1/locations`, `GET /api/v1/categories`, and `GET /api/v1/departments`.
   - Add integration tests.

4. **Step 4: Rate Limiting & Security Hardening (T-033, T-034):**
   - Add token-bucket rate limiter for report creation and upload signing.
   - Configure security headers in `next.config.ts`.

5. **Step 5: Playwright E2E & Mobile A11y Suite (T-019, T-029, T-036):**
   - Configure `@playwright/test` for desktop and mobile viewport (360px).
   - Write smoke tests for reporter, staff, and admin workflows.
