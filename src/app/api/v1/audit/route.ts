import { NextRequest } from "next/server"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, Errors, paginationParams } from "@/lib/api"
import { can } from "@/lib/permissions"

export async function GET(request: NextRequest) {
  return withAuth(async (user) => {
    if (!can(user, "audit:view")) {
      return Errors.forbidden()
    }

    const { page, pageSize, skip } = paginationParams(request.nextUrl.searchParams)
    const actionFilter = request.nextUrl.searchParams.get("action")?.trim()
    const entityFilter = request.nextUrl.searchParams.get("entity")?.trim()

    const where = {
      ...(actionFilter ? { action: { contains: actionFilter, mode: "insensitive" as const } } : {}),
      ...(entityFilter ? { entity: { equals: entityFilter, mode: "insensitive" as const } } : {}),
    }

    const [items, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: pageSize,
        skip,
        select: {
          id: true,
          action: true,
          entity: true,
          entityId: true,
          metadata: true,
          createdAt: true,
          actor: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      db.auditLog.count({ where }),
    ])

    return apiSuccess({
      items,
      total,
      page,
      pageSize,
    })
  })
}
