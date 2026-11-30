import { withAuth, apiSuccess, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { getSignedDownloadUrl } from '@/lib/storage'
import { isOverdue } from '@/lib/sla'
import { env } from '@/lib/env'
import { MOCK_REPORTS } from '@/lib/mock-data'

/**
 * GET /api/v1/staff/tasks
 * Reports assigned to the current user with status ASSIGNED or IN_PROGRESS,
 * ordered by dueAt ascending. Also supports query by status.
 */
export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { searchParams } = new URL(request.url)
      const { page, pageSize, skip } = paginationParams(searchParams)
      const statusParam = searchParams.get('status')

      const where: any = {
        assigneeId: user.id,
      }

      if (statusParam) {
        where.status = statusParam
      } else {
        where.status = { in: ['ASSIGNED', 'IN_PROGRESS'] }
      }

      try {
        const [items, total] = await Promise.all([
          db.report.findMany({
            where,
            skip,
            take: pageSize,
            orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
            include: {
              category: true,
              location: true,
              department: true,
              reporter: { select: { id: true, name: true, email: true } },
              media: { take: 2 },
              comments: { take: 5, orderBy: { createdAt: 'desc' } },
              history: { take: 1, orderBy: { createdAt: 'desc' } },
            },
          }),
          db.report.count({ where }),
        ])

        // Resolve thumbnail media URLs
        const enrichedItems = await Promise.all(
          items.map(async (item) => {
            const mediaWithUrls = await Promise.all(
              item.media.map(async (m) => {
                try {
                  const url = await getSignedDownloadUrl(m.key)
                  return { ...m, url }
                } catch {
                  return { ...m, url: '' }
                }
              })
            )

            return {
              ...item,
              media: mediaWithUrls,
              isOverdue: isOverdue(item.dueAt, item.status),
            }
          })
        )

        return apiSuccess({
          items: enrichedItems,
          page,
          pageSize,
          total,
        })
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn('[GET /api/v1/staff/tasks] Explicit development DEMO_MODE active')
          let fallback = MOCK_REPORTS.map((r) => ({
            id: r.id,
            ticketNo: r.ticketNo,
            priority: r.priority,
            status: r.status,
            description: r.description,
            createdAt: new Date().toISOString(),
            dueAt: r.dueAt ? new Date(Date.now() + 86400000 * 2).toISOString() : null,
            isOverdue: false,
            category: { id: 'cat-1', name: r.category },
            location: { building: r.building, floor: r.floor, room: r.room },
            department: { name: r.departmentName },
            reporter: { name: r.reporterName, email: r.reporterEmail },
            media: r.photos?.map((p, idx) => ({ id: `p-${idx}`, key: `key-${idx}`, kind: 'BEFORE', url: p.url })) || [],
          }))

          if (statusParam) {
            fallback = fallback.filter((f) => f.status === statusParam)
          } else {
            fallback = fallback.filter((f) => ['ASSIGNED', 'IN_PROGRESS'].includes(f.status))
          }

          return apiSuccess({
            items: fallback,
            page,
            pageSize,
            total: fallback.length,
            isOfflineFallback: true,
          })
        }
        console.error('[GET /api/v1/staff/tasks] Database error querying tasks:', dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[GET /api/v1/staff/tasks] error', err)
      return Errors.internal()
    }
  })
}
