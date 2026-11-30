import { NextRequest } from "next/server"
import { NotificationCategory } from "@prisma/client"
import { z } from "zod"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, apiError, paginationParams, fromZodError } from "@/lib/api"

const bulkActionSchema = z.object({
  action: z.enum(["mark_all_read"]),
})

const VALID_CATEGORIES = new Set<NotificationCategory>([
  "REPORT",
  "STAFF",
  "COMMUNITY",
  "ADMIN",
  "SECURITY",
])

export async function GET(request: NextRequest) {
  return withAuth(async (user) => {
    const searchParams = new URL(request.url).searchParams
    const { page, pageSize, skip } = paginationParams(searchParams)
    const unreadOnly = searchParams.get("unreadOnly") === "true"
    const categoryParam = searchParams.get("category")?.toUpperCase()
    const category =
      categoryParam && VALID_CATEGORIES.has(categoryParam as NotificationCategory)
        ? (categoryParam as NotificationCategory)
        : undefined

    const where = {
      userId: user.id,
      ...(unreadOnly ? { readAt: null } : {}),
      ...(category ? { category } : {}),
    }

    const [items, total, unreadCount] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
      }),
      db.notification.count({ where }),
      db.notification.count({
        where: { userId: user.id, readAt: null },
      }),
    ])

    return apiSuccess({
      items,
      total,
      unreadCount,
      page,
      pageSize,
    })
  })
}

export async function PATCH(request: NextRequest) {
  return withAuth(async (user) => {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = bulkActionSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const result = await db.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    })

    return apiSuccess({ updatedCount: result.count })
  })
}
