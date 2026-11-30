import { NextRequest } from "next/server"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, Errors } from "@/lib/api"
import { can } from "@/lib/permissions"
import { checkRateLimit } from "@/lib/rate-limit"

export async function GET(request: NextRequest) {
  return withAuth(async (user) => {
    const rl = checkRateLimit(`search:${user.id}`, 60, 60_000)
    if (!rl.allowed) {
      return Errors.rateLimited()
    }

    const q = (request.nextUrl.searchParams.get("q")?.trim() ?? "").slice(0, 100)
    if (q.length < 2) {
      return apiSuccess({ reports: [], posts: [], locations: [], categories: [], users: [] })
    }

    const reportScope =
      user.role === "SUPER_ADMIN"
        ? {}
        : user.role === "ADMIN" && user.departmentId
        ? { departmentId: user.departmentId }
        : user.role === "STAFF"
        ? { OR: [{ assigneeId: user.id }, { reporterId: user.id }] }
        : { reporterId: user.id }

    const canViewUsers =
      can(user, "user:view") &&
      (user.role === "SUPER_ADMIN" || Boolean(user.departmentId))

    const [reports, posts, locations, categories, users] = await Promise.all([
      db.report.findMany({
        where: {
          ...reportScope,
          OR: [
            { ticketNo: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { category: { name: { contains: q, mode: "insensitive" } } },
            { location: { building: { contains: q, mode: "insensitive" } } },
          ],
        },
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          ticketNo: true,
          status: true,
          priority: true,
          description: true,
          category: { select: { name: true } },
          location: { select: { building: true, room: true } },
        },
      }),
      db.communityPost.findMany({
        where: {
          status: "ACTIVE",
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { building: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          category: true,
          building: true,
        },
      }),
      db.location.findMany({
        where: {
          isActive: true,
          OR: [
            { building: { contains: q, mode: "insensitive" } },
            { floor: { contains: q, mode: "insensitive" } },
            { room: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 6,
        select: {
          id: true,
          building: true,
          floor: true,
          room: true,
        },
      }),
      db.category.findMany({
        where: {
          isActive: true,
          name: { contains: q, mode: "insensitive" },
        },
        take: 5,
        select: {
          id: true,
          name: true,
        },
      }),
      canViewUsers
        ? db.user.findMany({
            where: {
              ...(user.role === "ADMIN" && user.departmentId
                ? { departmentId: user.departmentId }
                : {}),
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
              ],
            },
            take: 5,
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          })
        : Promise.resolve([]),
    ])

    return apiSuccess({ reports, posts, locations, categories, users })
  })
}
