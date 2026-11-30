# CampusFixIt — Complete Product Structure & Navigation Audit

**Audit Date:** November 30, 2026  
**Stage:** Stage A — Complete Repository & Architecture Audit  
**Codebase:** Next.js 16.4.6 (App Router) + React 19 + Tailwind CSS + Prisma (PostgreSQL) + NextAuth v5 + S3 Storage + Resend

---

## 1. Executive Summary

CampusFixIt already has a strong backend foundation (PostgreSQL via Prisma, NextAuth v5 with Credentials & OAuth, centralized RBAC in `src/lib/permissions.ts`, strict workflow state machine in `src/server/workflow.ts`, SLA calculation, S3 signed uploads, auto-close cron, and community endpoints). However, the frontend structure is currently **fragmented**:
- Public-facing product pages (`/features`, `/how-it-works`, `/faq`, `/about`, `/contact`, `/terms`, `/accessibility`, `/community-guidelines`) do not exist yet; only `/` and `/privacy` exist.
- Authenticated users lack dedicated `/dashboard`, `/notifications`, `/profile`, `/settings`, `/community/saved`, and `/staff/dashboard` routes.
- `src/components/AppShell.tsx` currently uses a **client-side simulation role switcher** (`localStorage` + hardcoded demo names) instead of binding to the real NextAuth session (`useSession()`).
- `src/middleware.ts` only protects `/report/new`, `/my-reports`, `/staff`, and `/admin`—new authenticated routes (`/dashboard`, `/settings`, `/profile`, `/notifications`) must also be protected.
- Settings are currently only available at `/admin/settings` (Super Admin master data), leaving personal user preferences, appearance, notifications, account, and security settings unaddressed.

---

## 2. Existing Pages & Routes Inventory

### 2.1 Public & Root Pages
| Route | File | Status | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Working | Landing page with hero, 4-workflow grid, and `AppHeader`. Needs expansion into a full public website (problem/solution, features overview, role benefits, footer). |
| `/login` | `src/app/(public)/login/page.tsx` | Working | Sign-in, registration, forgot/reset password, and demo persona login. |
| `/privacy` | `src/app/(public)/privacy/page.tsx` | Working | Basic privacy policy page. |
| `/not-found` | `src/app/not-found.tsx` | Working | Custom 404 page. |

### 2.2 Authenticated Application Pages (`src/app/(app)/*`)
| Route | File | Access Control | Notes |
| :--- | :--- | :--- | :--- |
| `/report/new` | `src/app/(app)/report/new/page.tsx` | Middleware + Auth | 4-step damage report wizard with S3 signed uploads & camera capture. |
| `/my-reports` | `src/app/(app)/my-reports/page.tsx` | Middleware + Auth | Reporter's submitted tickets list with search/filter. |
| `/reports/[id]` | `src/app/(app)/reports/[id]/page.tsx` | Server + API | Ticket details, status timeline, before/after comparison, comments, role actions. |
| `/community` | `src/app/(app)/community/page.tsx` | Public/Auth | Campus feed with category filters, likes, comments. |
| `/community/create` | `src/app/(app)/community/create/page.tsx` | Auth | Create new community post with attachments. |
| `/community/[id]` | `src/app/(app)/community/[id]/page.tsx` | Public/Auth | Post details, nested comments/replies, likes, convert-to-report. |
| `/staff/tasks` | `src/app/(app)/staff/tasks/page.tsx` | `StaffLayout` (`STAFF`, `ADMIN`, `SUPER_ADMIN`) | Assigned task queue, start work, resolve with mandatory AFTER photo. |
| `/admin` | `src/app/(app)/admin/page.tsx` | `AdminLayout` (`ADMIN`, `SUPER_ADMIN`) | Admin triage & assignment dashboard. |
| `/admin/reports` | `src/app/(app)/admin/reports/page.tsx` | `AdminLayout` (`ADMIN`, `SUPER_ADMIN`) | Department-scoped/global report table & filters. |
| `/admin/analytics` | `src/app/(app)/admin/analytics/page.tsx` | `AdminLayout` (`ADMIN`, `SUPER_ADMIN`) | Analytics charts (trends, categories, SLA compliance). |
| `/admin/settings` | `src/app/(app)/admin/settings/page.tsx` | `AdminLayout` + API (`SUPER_ADMIN`) | Master data CRUD (Departments, Categories, Locations, Users). |

### 2.3 API Routes Inventory (`src/app/api/*`)
- **Auth & Health:** `/api/auth/[...nextauth]`, `/api/health`, `/api/v1/auth/register`, `/api/v1/auth/forgot-password`, `/api/v1/auth/reset-password`
- **Master Data:** `/api/v1/categories`, `/api/v1/categories/[id]`, `/api/v1/departments`, `/api/v1/departments/[id]`, `/api/v1/locations`, `/api/v1/locations/[id]`
- **Reports & Workflow:** `/api/v1/reports`, `/api/v1/reports/mine`, `/api/v1/reports/[id]`, `/api/v1/reports/[id]/status`, `/api/v1/reports/[id]/comments`, `/api/v1/reports/[id]/media`
- **Staff & Users:** `/api/v1/staff/tasks`, `/api/v1/users`, `/api/v1/users/[id]`, `/api/v1/users/staff`
- **Uploads & Cron:** `/api/v1/uploads/sign`, `/api/v1/uploads/file`, `/api/cron/auto-close`
- **Community:** `/api/v1/community/posts`, `/api/v1/community/posts/[id]`, `/api/v1/community/posts/[id]/comments`, `/api/v1/community/posts/[id]/likes`, `/api/v1/community/posts/[id]/convert-to-report`
- **Analytics:** `/api/v1/analytics`

---

## 3. Identified Gaps, Inconsistencies & Security Findings

### 3.1 Missing Public Website Pages
- `/features` — Categorized feature breakdown (Reporting, Tracking, Maintenance, Community, Admin, Accessibility)
- `/how-it-works` — Step-by-step journeys for Reporters, Administrators, and Maintenance Staff
- `/faq` — Searchable, categorized accordion FAQs reflecting actual implementation
- `/about` — Platform mission, principles, transparency, and responsible use
- `/contact` — Help & Support center with how-to guides, troubleshooting, and honest support channels
- `/terms`, `/accessibility`, `/community-guidelines` — Essential legal and policy pages

### 3.2 Missing Authenticated User Pages
- `/dashboard` — Personalized reporter/user dashboard with real stats (active, pending, resolved), recent activity, and quick actions
- `/notifications` — Real notification feed derived from status history, assignments, and comments
- `/profile` — User profile page with editable name/avatar (backed by a new `/api/v1/profile` endpoint) and real user activity
- `/settings` — Unified Settings Center (General, Appearance, Notifications, Profile, Account, Security, Privacy, Accessibility, Danger Zone)
- `/community/saved` — Saved/bookmarked posts (requires honest "not yet implemented" or DB-backed bookmarking; we will check if a `PostBookmark` model/API can be added or clearly scoped)
- `/staff/dashboard` — Dedicated Staff overview dashboard (assigned, in-progress, overdue, completed stats + quick actions)
- `/admin/moderation` & `/admin/audit` — Dedicated views for community flagged posts (`PostReport`) and `AuditLog` inspection (for `ADMIN`/`SUPER_ADMIN` per permissions)

### 3.3 Navigation & Security Inconsistencies
1. **Simulated Role Switcher in `AppShell.tsx`:** Currently `AppShell.tsx` defaults to `STAFF` and reads `localStorage.getItem("campusfixit_active_role")` with hardcoded demo names (`Ramesh Kumar`, `Priya Sharma`, etc.). It MUST use the real `useSession()` user from NextAuth and only fall back cleanly if unauthenticated (redirecting protected routes via middleware/layout).
2. **Duplicate Nav Definitions:** `AppHeader.tsx` and `AppShell.tsx` each maintain separate `ALL_NAV_LINKS` / `ALL_NAV_ITEMS` arrays. We should centralize navigation configuration in `src/lib/navigation.ts`.
3. **Middleware Coverage:** `src/middleware.ts` must be updated to include `/dashboard`, `/notifications`, `/profile`, `/settings`, and `/community/create` in `PROTECTED_PREFIXES`.
4. **`/admin/settings` Access:** `AdminLayout` allows `ADMIN` and `SUPER_ADMIN`, while `AppShell` only shows `/admin/settings` to `SUPER_ADMIN`. We should enforce `SUPER_ADMIN` on `/admin/settings` or clearly separate Department Settings (`ADMIN`) vs System/Master Data Settings (`SUPER_ADMIN`).

---

## 4. Database & API Readiness Assessment

- **Existing Models:** `Department`, `User`, `Account`, `Session`, `VerificationToken`, `Location`, `Category`, `Report`, `ReportMedia`, `Assignment`, `StatusHistory`, `Comment`, `Feedback`, `AuditLog`, `Holiday`, `TicketCounter`, `CommunityPost`, `PostAttachment`, `PostComment`, `PostLike`, `PostReport`.
- **Missing Backend Support for New Pages:**
  - `GET/PATCH /api/v1/profile` — Read & update authenticated user's own profile (`name`, `image`, password change).
  - `GET /api/v1/notifications` — Query real `StatusHistory`, `Assignment`, and `Comment`/`PostComment` events relevant to the signed-in user.
  - `GET /api/v1/search` — Permission-scoped global search across accessible Reports, Ticket IDs, Community Posts, and Locations.
  - `GET /api/v1/audit` — Super Admin audit log viewer backed by `AuditLog`.
  - `GET/PATCH /api/v1/community/reports` — Admin/Moderator view of `PostReport` moderation queue.
  - User preferences (theme, notification preferences, accessibility preferences) can persist cleanly in `localStorage` for client-only UI preferences (theme, reduced motion, density) AND/OR a user preferences endpoint if stored in DB. Per `AGENTS.md`, we must not change the Prisma schema without a migration and updating `docs/DATA_MODEL.md`, so we should only add Prisma changes if genuinely needed and properly migrated, or use existing tables + clean local persistence for client UI preferences while keeping all security/profile/report/notification data 100% server-backed.

---

## 5. Recommended Navigation Architecture

### 5.1 Public Navigation (`PublicNavbar` + `PublicFooter`)
- **Links:** Home (`/`), Features (`/features`), How It Works (`/how-it-works`), FAQ (`/faq`), About (`/about`), Contact (`/contact`)
- **Actions:** Theme Toggle, Sign In (`/login`), Get Started (`/login?mode=register` or `/report/new`)

### 5.2 Authenticated Navigation (`AppShell` + `src/lib/navigation.ts`)
- **Core (All Authenticated Roles):**
  - Dashboard (`/dashboard`) — Reporter/overview home
  - Report Damage (`/report/new`)
  - My Reports (`/my-reports`)
  - Campus Feed (`/community`)
  - Notifications (`/notifications`)
- **Staff (`STAFF`, `ADMIN`, `SUPER_ADMIN`):**
  - Staff Dashboard (`/staff/dashboard`)
  - My Tasks (`/staff/tasks`)
- **Admin (`ADMIN`, `SUPER_ADMIN`):**
  - Admin Dashboard (`/admin`)
  - Report Management (`/admin/reports`)
  - Analytics (`/admin/analytics`)
  - Moderation (`/admin/moderation`)
- **Super Admin (`SUPER_ADMIN`):**
  - System & Master Data (`/admin/settings`)
  - Audit Logs (`/admin/audit`)
- **Account & Support (User Menu + Sidebar Footer):**
  - My Profile (`/profile`)
  - Settings (`/settings`)
  - Help & Support (`/contact` / `/faq`)
  - Sign Out (`signOut()`)

---

## 6. Staged Implementation Plan

1. **Stage A (Current):** Complete audit & `docs/COMPLETE_PRODUCT_STRUCTURE_AUDIT.md`.
2. **Stage B & C:** Centralize navigation (`src/lib/navigation.ts`), create `PublicNavbar` and `PublicFooter`, polish shared UI primitives.
3. **Stage D:** Build complete public website (`/`, `/features`, `/how-it-works`, `/faq`, `/about`, `/contact`, `/terms`, `/accessibility`, `/community-guidelines`, `/privacy`).
4. **Stage E:** Upgrade `AppShell` (real NextAuth session, breadcrumbs, notifications bell, user profile menu, `⌘K` Command Palette) and update `src/middleware.ts`.
5. **Stage F, G, H, I, J:** Build `/dashboard`, `/notifications`, `/profile`, `/settings`, `/community/saved`, `/staff/dashboard`, `/admin/moderation`, `/admin/audit`, and supporting APIs (`/api/v1/profile`, `/api/v1/notifications`, `/api/v1/search`, `/api/v1/audit`, `/api/v1/community/reports`).
6. **Stage K & L:** Responsive & accessibility QA, run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, and document everything in `docs/COMPLETE_NAVIGATION_AND_PAGE_IMPLEMENTATION.md`.
