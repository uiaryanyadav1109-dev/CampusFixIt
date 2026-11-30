import { NotificationCategory, type Prisma } from "@prisma/client"
import { db } from "@/lib/db"
import { sanitizeCallbackUrl } from "@/lib/safe-redirect"

export interface CreateNotificationInput {
  userId: string
  category: NotificationCategory
  type: string
  title: string
  message: string
  entityType?: string
  entityId?: string
  href: string
  groupKey?: string
  metadata?: Prisma.InputJsonValue
}

/**
 * Checks whether the user's persisted UserSettings allow this notification type.
 * SECURITY notifications and critical ADMIN alerts are never suppressed.
 */
async function shouldDeliverInApp(
  userId: string,
  category: NotificationCategory,
  type: string
): Promise<boolean> {
  if (category === "SECURITY" || type === "SYSTEM_ALERT") {
    return true
  }

  try {
    const settings = await db.userSettings.findUnique({
      where: { userId },
      select: {
        inAppNotifications: true,
        notifyStatusUpdates: true,
        notifyAssignments: true,
        notifyCommunityReplies: true,
        notifySlaEscalations: true,
      },
    })

    if (!settings) return true
    if (!settings.inAppNotifications) return false

    if (category === "COMMUNITY" && !settings.notifyCommunityReplies) return false
    if (
      (type === "REPORT_ASSIGNED" || type === "REPORT_REASSIGNED") &&
      !settings.notifyAssignments
    ) {
      return false
    }
    if (type === "SLA_OVERDUE" && !settings.notifySlaEscalations) return false
    if (
      category === "REPORT" &&
      type !== "REPORT_ASSIGNED" &&
      !settings.notifyStatusUpdates
    ) {
      return false
    }

    return true
  } catch {
    return true
  }
}

/**
 * Centralized, idempotent notification creator.
 * Respects user preferences, sanitizes destination URLs, and never throws to break callers.
 */
export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    const allowed = await shouldDeliverInApp(input.userId, input.category, input.type)
    if (!allowed) return

    const safeHref = sanitizeCallbackUrl(input.href, "/notifications")

    if (input.groupKey) {
      await db.notification.upsert({
        where: {
          userId_groupKey: {
            userId: input.userId,
            groupKey: input.groupKey,
          },
        },
        update: {
          title: input.title,
          message: input.message,
          href: safeHref,
          readAt: null,
          metadata: input.metadata ?? undefined,
          createdAt: new Date(),
        },
        create: {
          userId: input.userId,
          category: input.category,
          type: input.type,
          title: input.title,
          message: input.message,
          entityType: input.entityType ?? null,
          entityId: input.entityId ?? null,
          href: safeHref,
          groupKey: input.groupKey,
          metadata: input.metadata ?? undefined,
        },
      })
      return
    }

    await db.notification.create({
      data: {
        userId: input.userId,
        category: input.category,
        type: input.type,
        title: input.title,
        message: input.message,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        href: safeHref,
        metadata: input.metadata ?? undefined,
      },
    })
  } catch (err) {
    console.warn("[notifications] Failed to persist notification:", err)
  }
}

/**
 * Sends a notification to multiple unique user IDs, excluding an optional actorId.
 */
export async function notifyUsers(
  userIds: Array<string | null | undefined>,
  actorId: string | null | undefined,
  build: (userId: string) => CreateNotificationInput
): Promise<void> {
  const uniqueIds = Array.from(
    new Set(userIds.filter((id): id is string => Boolean(id && id !== actorId)))
  )
  await Promise.all(uniqueIds.map((uid) => createNotification(build(uid))))
}

/**
 * Emits persistent notifications for report workflow transitions.
 */
export async function notifyReportTransition(params: {
  reportId: string
  ticketNo: string
  toStatus: string
  actorId: string | null
  reporterId: string
  assigneeId: string | null
  note?: string
}): Promise<void> {
  const { reportId, ticketNo, toStatus, actorId, reporterId, assigneeId, note } = params
  const href = `/reports/${reportId}`
  const statusLabel = toStatus.replace("_", " ")

  // Notify reporter of status updates (except when reporter triggered it themselves)
  if (reporterId && reporterId !== actorId) {
    await createNotification({
      userId: reporterId,
      category: "REPORT",
      type: `REPORT_${toStatus}`,
      title: `${ticketNo} is now ${statusLabel}`,
      message: note ? note : `Your report ${ticketNo} transitioned to ${statusLabel}.`,
      entityType: "Report",
      entityId: reportId,
      href,
      groupKey: `report:${reportId}:status:${toStatus}:reporter`,
    })
  }

  // Notify assigned maintenance staff on assignment or reopening
  if (assigneeId && assigneeId !== actorId) {
    if (toStatus === "ASSIGNED" || toStatus === "IN_PROGRESS") {
      await createNotification({
        userId: assigneeId,
        category: "STAFF",
        type: toStatus === "ASSIGNED" ? "REPORT_ASSIGNED" : "REPORT_REOPENED",
        title:
          toStatus === "ASSIGNED"
            ? `New assignment: ${ticketNo}`
            : `Task reopened: ${ticketNo}`,
        message: note ? note : `Ticket ${ticketNo} requires your maintenance attention.`,
        entityType: "Report",
        entityId: reportId,
        href,
        groupKey: `report:${reportId}:staff:${toStatus}:${assigneeId}`,
      })
    }
  }
}
