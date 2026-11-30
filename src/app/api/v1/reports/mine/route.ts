import { withAuth, apiSuccess, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { getSignedDownloadUrl } from '@/lib/storage'
import { env } from '@/lib/env'
import { ReportStatus } from '@prisma/client'
import { MOCK_REPORTS } from '@/lib/mock-data'

/**
 * GET /api/v1/reports/mine
 * Retrieves reports submitted by the authenticated user, newest first.
 * Supports status query filtering and standard pagination.
 * Includes graceful offline fallback if local PostgreSQL is unreachable.
 */
export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      const { searchParams } = new URL(request.url)
      const { page, pageSize, skip } = paginationParams(searchParams)
      const statusParam = searchParams.get('status')

      const where: any = {
        reporterId: user.id,
      }

      if (statusParam && statusParam !== 'ALL') {
        if (statusParam === 'ACTIVE') {
          where.status = { in: ['SUBMITTED', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS'] }
        } else if (Object.values(ReportStatus).includes(statusParam as ReportStatus)) {
          where.status = statusParam as ReportStatus
        }
      }

      try {
        const [reports, total] = await Promise.all([
          db.report.findMany({
            where,
            skip,
            take: pageSize,
            orderBy: { createdAt: 'desc' },
            include: {
              category: true,
              location: true,
              department: true,
              assignee: { select: { id: true, name: true } },
              media: { take: 1, orderBy: { createdAt: 'asc' } },
            },
          }),
          db.report.count({ where }),
        ])

        // Enrich media items with signed download URLs
        const enrichedReports = await Promise.all(
          reports.map(async (r) => {
            let thumbnailUrl: string | null = null
            if (r.media && r.media.length > 0) {
              try {
                thumbnailUrl = await getSignedDownloadUrl(r.media[0].key)
              } catch {
                thumbnailUrl = null
              }
            }

            return {
              id: r.id,
              ticketNo: r.ticketNo,
              category: r.category?.name ?? 'General Maintenance',
              description: r.description,
              building: r.location?.building ?? 'Main Campus',
              floor: r.location?.floor ?? 'Ground',
              room: r.location?.room ?? 'General',
              priority: r.priority,
              status: r.status,
              createdAt: r.createdAt.toISOString(),
              dueAt: r.dueAt ? r.dueAt.toISOString() : null,
              assigneeName: r.assignee?.name ?? null,
              departmentName: r.department?.name ?? 'General Maintenance',
              thumbnailUrl,
            }
          })
        )

        return apiSuccess({
          items: enrichedReports,
          page,
          pageSize,
          total,
        })
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn('[GET /api/v1/reports/mine] Explicit development DEMO_MODE active')
          let fallback = MOCK_REPORTS.map((r) => ({
            id: r.id,
            ticketNo: r.ticketNo,
            category: r.category,
            description: r.description,
            building: r.building,
            floor: r.floor,
            room: r.room,
            priority: r.priority,
            status: r.status,
            createdAt: new Date().toISOString(),
            dueAt: r.dueAt ? new Date(Date.now() + 86400000 * 3).toISOString() : null,
            assigneeName: r.assigneeName || null,
            departmentName: r.departmentName,
            thumbnailUrl: r.photos?.[0]?.url || null,
          }))

          if (statusParam && statusParam !== 'ALL') {
            if (statusParam === 'ACTIVE') {
              fallback = fallback.filter((f) => ['SUBMITTED', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS'].includes(f.status))
            } else {
              fallback = fallback.filter((f) => f.status === statusParam)
            }
          }

          return apiSuccess({
            items: fallback,
            page,
            pageSize,
            total: fallback.length,
            isOfflineFallback: true,
          })
        }
        console.error('[GET /api/v1/reports/mine] Database error querying user reports:', dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[GET /api/v1/reports/mine] unexpected error:', err)
      return Errors.internal()
    }
  })
}
