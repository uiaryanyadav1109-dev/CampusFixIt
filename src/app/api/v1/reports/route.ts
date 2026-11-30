import { withAuth, fromZodError, apiCreated, apiSuccess, paginationParams, apiError, Errors } from '@/lib/api'
import { createReportSchema } from '@/schemas/reports'
import { generateTicketNumber } from '@/server/ticket'
import { db } from '@/lib/db'
import { can, type Role } from '@/lib/permissions'
import { getSignedDownloadUrl, verifyStorageKeyOwner, getLocalFile } from '@/lib/storage'
import { sendNotificationEmail } from '@/lib/email'
import { env } from '@/lib/env'
import { Priority, ReportStatus } from '@prisma/client'
import { MOCK_REPORTS } from '@/lib/mock-data'

/**
 * POST /api/v1/reports
 * Submits a new campus damage report with automatic ticket generation,
 * atomic sequencing, location resolution, and media attachment.
 */
export async function POST(request: Request) {
  return withAuth(async (user) => {
    try {
      const json = await request.json()
      const parsed = createReportSchema.safeParse(json)

      if (!parsed.success) {
        return fromZodError(parsed.error)
      }

      const {
        categoryId,
        building,
        floor,
        room,
        locationDirections,
        description,
        priority,
        mediaKeys,
      } = parsed.data

      // 1. Generate unique, human-readable ticket number
      const ticketNo = await generateTicketNumber()

      // 2. Resolve or find category
      let category = await db.category.findFirst({
        where: {
          OR: [{ id: categoryId }, { name: { equals: categoryId, mode: 'insensitive' } }],
        },
      })

      if (!category) {
        // Fallback: use first active category if database has seeded categories
        category = await db.category.findFirst({ where: { isActive: true } })
        if (!category) {
          category = await db.category.create({
            data: {
              name: categoryId.startsWith('cat-') ? 'General Maintenance' : categoryId,
              defaultPriority: 'NORMAL',
            },
          })
        }
      }

      // 3. Resolve or upsert Location
      let location = await db.location.findFirst({
        where: { building, floor, room },
      })

      if (!location) {
        location = await db.location.create({
          data: {
            building: building.trim(),
            floor: floor.trim(),
            room: room.trim(),
          },
        })
      }

      // 4. Determine department and priority
      const departmentId = category.defaultDepartmentId
      const finalPriority = (priority as Priority) || category.defaultPriority || 'NORMAL'

      // Combine description with optional additional directions
      const finalDescription = locationDirections?.trim()
        ? `${description.trim()}\n\n[Location Notes: ${locationDirections.trim()}]`
        : description.trim()

      // 5. Create Report record
      const report = await db.report.create({
        data: {
          ticketNo,
          reporterId: user.id,
          categoryId: category.id,
          locationId: location.id,
          departmentId: departmentId || null,
          description: finalDescription,
          priority: finalPriority,
          status: 'SUBMITTED',
        },
        include: {
          category: true,
          location: true,
          department: true,
        },
      })

      // 6. Record initial StatusHistory row
      await db.statusHistory.create({
        data: {
          reportId: report.id,
          fromStatus: null,
          toStatus: 'SUBMITTED',
          changedById: user.id,
          note: 'Report submitted by reporter.',
        },
      })

      // 7. Attach media records if keys provided
      if (mediaKeys && mediaKeys.length > 0) {
        if (mediaKeys.length > 5) {
          return apiError(400, 'VALIDATION_ERROR', 'Maximum 5 photographs allowed per report')
        }

        for (const key of mediaKeys) {
          // Verify that key is owned by the submitting user
          if (!verifyStorageKeyOwner(user.id, key)) {
            return Errors.forbidden()
          }
        }

        await Promise.all(
          mediaKeys.map((key) => {
            const local = getLocalFile(key)
            const detectedMime = local?.mimeType || (key.endsWith('.png') ? 'image/png' : key.endsWith('.webp') ? 'image/webp' : 'image/jpeg')
            const detectedSize = local?.size || (1024 * 500)

            return db.reportMedia.create({
              data: {
                reportId: report.id,
                key,
                kind: 'BEFORE',
                mimeType: detectedMime,
                sizeBytes: detectedSize,
                uploadedById: user.id,
              },
            })
          })
        )
      }

      // 8. Record AuditLog
      try {
        await db.auditLog.create({
          data: {
            actorId: user.id,
            action: 'report.created',
            entity: 'Report',
            entityId: report.id,
            metadata: { ticketNo, category: category.name, location: `${building} ${room}` },
          },
        })
      } catch (auditErr) {
        console.warn('[report] AuditLog write skipped:', auditErr)
      }

      // 9. Dispatch Submission Notification Email (Non-blocking)
      try {
        const appUrl = env.APP_URL || 'http://localhost:3000'
        await sendNotificationEmail({
          to: user.email,
          event: 'REPORT_SUBMITTED',
          data: {
            ticketNo: report.ticketNo,
            title: report.category.name,
            status: 'SUBMITTED',
            recipientName: user.name || 'Campus Resident',
            priority: report.priority,
            location: `${report.location.building} ${report.location.room}`,
            reportUrl: `${appUrl}/reports/${report.id}`,
            timestamp: new Date().toLocaleString('en-US', { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short' }) + ' UTC',
          },
        }).catch((emailErr) => console.warn('[report] Submission email dispatch non-fatal failure:', emailErr))
      } catch (emailErr) {
        console.warn('[report] Non-fatal notification error:', emailErr)
      }

      return apiCreated({
        id: report.id,
        ticketNo: report.ticketNo,
        status: report.status,
        priority: report.priority,
        category: report.category.name,
        building: report.location.building,
        floor: report.location.floor,
        room: report.location.room,
        description: report.description,
        createdAt: report.createdAt.toISOString(),
      })
    } catch (err) {
      console.error('[reports] Error creating report:', err)
      return Errors.internal()
    }
  })
}

/**
 * GET /api/v1/reports
 * Lists reports with role scoping and filters (ADMIN / SUPER_ADMIN).
 */
export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      const { searchParams } = new URL(request.url)
      const { page, pageSize, skip } = paginationParams(searchParams)

      // Role check
      const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
      const isStaff = user.role === 'STAFF'

      if (!isAdmin && !isStaff) {
        return Errors.forbidden()
      }

      const where: Record<string, unknown> = {}

      if (user.role === 'ADMIN' && user.departmentId) {
        where.departmentId = user.departmentId
      }

      const status = searchParams.get('status')
      if (status && status !== 'ALL') {
        where.status = status as ReportStatus
      }

      const priority = searchParams.get('priority')
      if (priority && priority !== 'ALL') {
        where.priority = priority as Priority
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
              reporter: { select: { id: true, name: true, email: true } },
              assignee: { select: { id: true, name: true, email: true } },
            },
          }),
          db.report.count({ where }),
        ])

        const items = reports.map((r) => ({
          id: r.id,
          ticketNo: r.ticketNo,
          category: r.category?.name ?? 'General Maintenance',
          description: r.description,
          building: r.location?.building ?? 'Campus',
          floor: r.location?.floor ?? 'Ground',
          room: r.location?.room ?? 'General',
          priority: r.priority,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          dueAt: r.dueAt ? r.dueAt.toISOString() : null,
          reporterName: r.reporter?.name ?? 'Campus Reporter',
          assigneeName: r.assignee?.name ?? null,
          departmentName: r.department?.name ?? 'Unassigned',
        }))

        return apiSuccess({ items, page, pageSize, total })
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn('[reports] Explicit development DEMO_MODE active')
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
            reporterName: r.reporterName,
            assigneeName: r.assigneeName || null,
            departmentName: r.departmentName,
          }))
          if (status && status !== 'ALL') {
            fallback = fallback.filter((f) => f.status === status)
          }
          return apiSuccess({ items: fallback, page, pageSize, total: fallback.length, isOfflineFallback: true })
        }
        console.error('[reports] Database error querying reports:', dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[reports] Error listing reports:', err)
      return Errors.internal()
    }
  })
}
