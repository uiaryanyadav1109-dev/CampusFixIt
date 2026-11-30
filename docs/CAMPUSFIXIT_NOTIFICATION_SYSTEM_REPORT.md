# CampusFixIt — Complete Persistent Notification System Report

**Date:** November 30, 2026  
**Verification Basis:** `npm run typecheck` (0 errors), `npm run test` (22/22 suites, 151/151 tests passed), `npx next build --webpack` (76/76 routes compiled, exit code 0).

---

## 1. Architecture & Database Schema

- **Prisma Model (`prisma/schema.prisma`):**
  - Added `enum NotificationCategory` (`REPORT`, `STAFF`, `COMMUNITY`, `ADMIN`, `SECURITY`).
  - Added `model Notification` (`id`, `userId`, `category`, `type`, `title`, `message`, `entityType`, `entityId`, `href`, `groupKey`, `metadata`, `readAt`, `createdAt`).
  - Indexes: `@@index([userId, readAt, createdAt])`, `@@index([userId, category, createdAt])`, and `@@unique([userId, groupKey])` for idempotent deduplication.
  - Applied migration `20261130083209_add_persistent_notifications` to Neon PostgreSQL.

---

## 2. Centralized Notification Service & Event Triggers

Implemented in `src/server/notifications.ts`:
- **`createNotification()`:** Checks recipient's `UserSettings` (`inAppNotifications`, `notifyStatusUpdates`, `notifyAssignments`, `notifyCommunityReplies`, `notifySlaEscalations`), never suppresses `SECURITY` or `SYSTEM_ALERT` notifications, sanitizes `href` via `sanitizeCallbackUrl()`, upserts when `groupKey` is provided, and catches errors so primary transactions never roll back.
- **`notifyReportTransition()`:** Integrated into `src/server/workflow.ts` (`VERIFIED`, `REJECTED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `REOPENED`), notifying the reporter and/or assigned staff while excluding the actor.
- **Additional Triggers:**
  - `POST /api/v1/drafts/[id]/submit`: Creates `REPORT_SUBMITTED` notification.
  - `POST /api/v1/reports/[id]/comments`: Creates `REPORT_COMMENT` notifications for relevant participants.
  - `POST /api/v1/community/posts/[id]/comments`: Creates `COMMUNITY_COMMENT` / `COMMUNITY_REPLY` notifications for post authors.
  - `POST /api/v1/community/posts/[id]/likes`: Creates deduplicated `COMMUNITY_LIKE` (`groupKey: like:<postId>:<userId>`).
  - `PATCH /api/v1/community/reports`: Creates `COMMUNITY_MODERATION` notification for the reporting user.

---

## 3. APIs, UI & Refresh Behavior

- **APIs:**
  - `GET /api/v1/notifications`: Paginated (`page`, `pageSize`), filterable by `unreadOnly=true` and `category`, returning `{ items, total, unreadCount, page, pageSize }`.
  - `PATCH /api/v1/notifications`: Bulk `mark_all_read`.
  - `PATCH / DELETE /api/v1/notifications/[id]`: Ownership-enforced (`existing.userId === user.id`) read/unread toggle and dismiss/delete.
- **Notification Center (`/notifications`):** All/Unread tabs, Category pills, Mark Read/Unread, Mark All Read, Dismiss/Delete, Pagination, Loading/Empty/Error+Retry states.
- **Header Bell & Preview (`src/components/AppShell.tsx`):** Displays real `unreadCount` badge, recent notification dropdown preview with inline Mark Read & Mark All Read, and refreshes on mount, route navigation, and window focus (note: WebSockets/SSE realtime push is not used; focus + navigation refresh keeps serverless Neon queries efficient).

---

## 4. Tests & Remaining Limitations

- **`npm run typecheck`:** Passed (**0 errors**).
- **`npm run test`:** Passed (**22/22 suites, 151/151 tests**), including [`tests/api/notifications.test.ts`](file:///d:/CampusFixIt/tests/api/notifications.test.ts) (5 tests covering preferences, security bypass, `href` sanitization, `groupKey` deduplication, workflow recipient selection, pagination, mark-all-read, and ownership isolation).
- **`npx next build --webpack`:** Passed (**76/76 routes compiled**, exit code 0).
- **Remaining Limitations:** Realtime WebSocket/push delivery is not implemented (focus + navigation refresh is used instead); transactional email delivery requires setting a live `RESEND_API_KEY` in `.env`.
