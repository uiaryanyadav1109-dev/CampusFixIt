import { describe, it, expect, vi, beforeEach } from "vitest"
import { GET as listNotifications, PATCH as bulkNotifications } from "@/app/api/v1/notifications/route"
import { PATCH as patchNotification, DELETE as deleteNotification } from "@/app/api/v1/notifications/[id]/route"
import { createNotification, notifyReportTransition } from "@/server/notifications"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"

describe("Persistent Notification System", () => {
  const userA = {
    id: "user-a",
    name: "User A",
    email: "a@college.edu",
    role: "REPORTER",
    departmentId: null,
    isActive: true,
  }

  const userB = {
    id: "user-b",
    name: "User B",
    email: "b@college.edu",
    role: "REPORTER",
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: userA,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)
  })

  it("respects user notification preferences except for SECURITY alerts and sanitizes href", async () => {
    vi.spyOn(db.userSettings, "findUnique").mockResolvedValue({
      inAppNotifications: false,
      notifyStatusUpdates: false,
      notifyAssignments: false,
      notifyCommunityReplies: false,
      notifySlaEscalations: false,
    } as any)

    const createSpy = vi.spyOn(db.notification, "create").mockResolvedValue({} as any)

    // Suppressed when inAppNotifications = false
    await createNotification({
      userId: userA.id,
      category: "REPORT",
      type: "REPORT_VERIFIED",
      title: "Verified",
      message: "Your report was verified",
      href: "/reports/1",
    })
    expect(createSpy).not.toHaveBeenCalled()

    // SECURITY notification is never suppressed and unsafe href is sanitized
    await createNotification({
      userId: userA.id,
      category: "SECURITY",
      type: "PASSWORD_CHANGED",
      title: "Password Changed",
      message: "Your password was updated",
      href: "https://evil.example/phish",
    })
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          href: "/notifications",
        }),
      })
    )
  })

  it("uses upsert with groupKey to prevent duplicate notifications", async () => {
    vi.spyOn(db.userSettings, "findUnique").mockResolvedValue(null)
    const upsertSpy = vi.spyOn(db.notification, "upsert").mockResolvedValue({} as any)

    await createNotification({
      userId: userA.id,
      category: "COMMUNITY",
      type: "COMMUNITY_LIKE",
      title: "Post liked",
      message: "Liked your post",
      href: "/community/post-1",
      groupKey: "like:post-1:user-b",
    })

    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_groupKey: { userId: userA.id, groupKey: "like:post-1:user-b" } },
      })
    )
  })

  it("notifies both reporter and assigned staff appropriately on workflow transitions", async () => {
    vi.spyOn(db.userSettings, "findUnique").mockResolvedValue(null)
    const upsertSpy = vi.spyOn(db.notification, "upsert").mockResolvedValue({} as any)

    await notifyReportTransition({
      reportId: "rep-1",
      ticketNo: "CPD-2026-00001",
      toStatus: "ASSIGNED",
      actorId: "admin-1",
      reporterId: "user-a",
      assigneeId: "staff-1",
    })

    expect(upsertSpy).toHaveBeenCalledTimes(2)
  })

  it("lists paginated notifications with unreadCount and marks all read", async () => {
    vi.spyOn(db.notification, "findMany").mockResolvedValue([
      {
        id: "n-1",
        userId: userA.id,
        category: "REPORT",
        type: "REPORT_VERIFIED",
        title: "Report verified",
        message: "Verified by admin",
        href: "/reports/1",
        readAt: null,
        createdAt: new Date(),
      },
    ] as any)
    vi.spyOn(db.notification, "count")
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1)

    const listRes = await listNotifications(
      new Request("http://localhost/api/v1/notifications?unreadOnly=true&category=REPORT") as any
    )
    const listBody = await listRes.json()
    expect(listRes.status).toBe(200)
    expect(listBody.unreadCount).toBe(1)
    expect(listBody.items).toHaveLength(1)

    vi.spyOn(db.notification, "updateMany").mockResolvedValue({ count: 1 })
    const markAllRes = await bulkNotifications(
      new Request("http://localhost/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      }) as any
    )
    const markAllBody = await markAllRes.json()
    expect(markAllRes.status).toBe(200)
    expect(markAllBody.updatedCount).toBe(1)
  })

  it("enforces ownership on single notification mark-read and delete", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: userB,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.notification, "findUnique").mockResolvedValue({
      id: "n-1",
      userId: userA.id,
    } as any)

    const ctx = { params: Promise.resolve({ id: "n-1" }) }

    const patchRes = await patchNotification(
      new Request("http://localhost/api/v1/notifications/n-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: true }),
      }) as any,
      ctx
    )
    expect(patchRes.status).toBe(403)

    const delRes = await deleteNotification(
      new Request("http://localhost/api/v1/notifications/n-1", { method: "DELETE" }) as any,
      ctx
    )
    expect(delRes.status).toBe(403)
  })
})
