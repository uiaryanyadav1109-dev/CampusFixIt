import { Prisma, ReportStatus } from '@prisma/client'
import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { mapQuerySchema, MapTimeRange } from '@/schemas/map'

const OPEN_STATUSES: ReportStatus[] = ['SUBMITTED', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS']
const RESOLVED_STATUSES: ReportStatus[] = ['RESOLVED', 'CLOSED']
const VALID_STATUSES = new Set<string>(Object.values(ReportStatus))

function getCutoffDate(range?: MapTimeRange): Date | null {
  if (!range || range === 'all') return null
  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000
  switch (range) {
    case '24h':
      return new Date(now - dayMs)
    case '7d':
      return new Date(now - 7 * dayMs)
    case '30d':
      return new Date(now - 30 * dayMs)
    case '90d':
      return new Date(now - 90 * dayMs)
  }
}

export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      const { searchParams } = new URL(request.url)
      const parsed = mapQuerySchema.safeParse({
        status: searchParams.get('status') ?? undefined,
        categoryId: searchParams.get('categoryId') ?? undefined,
        building: searchParams.get('building') ?? undefined,
        priority: searchParams.get('priority') ?? undefined,
        timeRange: searchParams.get('timeRange') ?? undefined,
        issueType: searchParams.get('issueType') ?? undefined,
        q: searchParams.get('q') ?? undefined,
        verifiedOnly: searchParams.get('verifiedOnly') ?? undefined,
      })

      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const { status, categoryId, building, priority, timeRange, issueType, q, verifiedOnly } =
        parsed.data

      const locationWhere: Prisma.LocationWhereInput = {
        isActive: true,
        ...(building ? { building } : {}),
        ...(verifiedOnly === 'true' ? { coordinatesVerified: true } : {}),
        ...(q
          ? {
              OR: [
                { building: { contains: q, mode: 'insensitive' } },
                { floor: { contains: q, mode: 'insensitive' } },
                { room: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      }

      const reportWhere: Prisma.ReportWhereInput = {
        location: {
          isActive: true,
          ...(building ? { building } : {}),
          ...(verifiedOnly === 'true' ? { coordinatesVerified: true } : {}),
        },
      }

      // Department-scoped admins see their department's reports; staff see assigned or department reports
      if (user.role === 'ADMIN' && user.departmentId) {
        reportWhere.departmentId = user.departmentId
      } else if (user.role === 'STAFF') {
        reportWhere.OR = [
          { assigneeId: user.id },
          ...(user.departmentId ? [{ departmentId: user.departmentId }] : []),
        ]
      }

      if (categoryId) {
        reportWhere.categoryId = categoryId
      }

      if (priority) {
        reportWhere.priority = priority
      }

      if (issueType === 'OPEN') {
        reportWhere.status = { in: OPEN_STATUSES }
      } else if (issueType === 'CRITICAL') {
        reportWhere.priority = 'CRITICAL'
        reportWhere.status = { in: OPEN_STATUSES }
      } else if (issueType === 'RESOLVED') {
        reportWhere.status = { in: RESOLVED_STATUSES }
      }

      if (status && status !== 'ALL') {
        const requestedStatuses = status
          .split(',')
          .map((s) => s.trim())
          .filter((s): s is ReportStatus => VALID_STATUSES.has(s))

        if (requestedStatuses.length > 0) {
          reportWhere.status = { in: requestedStatuses }
        }
      }

      const cutoff = getCutoffDate(timeRange)
      if (cutoff) {
        reportWhere.createdAt = { gte: cutoff }
      }

      if (q) {
        const searchCondition: Prisma.ReportWhereInput = {
          OR: [
            { ticketNo: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
            { location: { building: { contains: q, mode: 'insensitive' } } },
            { location: { floor: { contains: q, mode: 'insensitive' } } },
            { location: { room: { contains: q, mode: 'insensitive' } } },
            { category: { name: { contains: q, mode: 'insensitive' } } },
          ],
        }
        reportWhere.AND = [...(Array.isArray(reportWhere.AND) ? reportWhere.AND : []), searchCondition]
      }

      const [locations, reports, totalMatchingReports, categories] = await Promise.all([
        db.location.findMany({
          where: locationWhere,
          orderBy: [{ building: 'asc' }, { floor: 'asc' }, { room: 'asc' }],
          select: {
            id: true,
            building: true,
            floor: true,
            room: true,
            areaType: true,
            latitude: true,
            longitude: true,
            coordinatesVerified: true,
            verifiedAt: true,
          },
        }),
        db.report.findMany({
          where: reportWhere,
          orderBy: [{ createdAt: 'desc' }],
          take: 500,
          select: {
            id: true,
            ticketNo: true,
            description: true,
            priority: true,
            status: true,
            reporterId: true,
            assigneeId: true,
            createdAt: true,
            dueAt: true,
            resolvedAt: true,
            category: {
              select: {
                id: true,
                name: true,
              },
            },
            location: {
              select: {
                id: true,
                building: true,
                floor: true,
                room: true,
                areaType: true,
                latitude: true,
                longitude: true,
                coordinatesVerified: true,
              },
            },
          },
        }),
        db.report.count({ where: reportWhere }),
        db.category.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, name: true },
        }),
      ])

      const locationStats = new Map<
        string,
        { openCount: number; criticalCount: number; resolvedCount: number; totalCount: number }
      >()

      for (const r of reports) {
        const current = locationStats.get(r.location.id) ?? {
          openCount: 0,
          criticalCount: 0,
          resolvedCount: 0,
          totalCount: 0,
        }
        current.totalCount += 1
        if (OPEN_STATUSES.includes(r.status)) {
          current.openCount += 1
          if (r.priority === 'CRITICAL') {
            current.criticalCount += 1
          }
        } else if (RESOLVED_STATUSES.includes(r.status)) {
          current.resolvedCount += 1
        }
        locationStats.set(r.location.id, current)
      }

      const enrichedLocations = locations.map((loc) => {
        const stats = locationStats.get(loc.id) ?? {
          openCount: 0,
          criticalCount: 0,
          resolvedCount: 0,
          totalCount: 0,
        }
        return {
          ...loc,
          ...stats,
        }
      })

      const buildingMap = new Map<
        string,
        {
          building: string
          locationCount: number
          verifiedCount: number
          unverifiedCount: number
          latSum: number
          lngSum: number
          coordCount: number
          openCount: number
          criticalCount: number
          resolvedCount: number
          totalCount: number
        }
      >()

      for (const loc of enrichedLocations) {
        const entry = buildingMap.get(loc.building) ?? {
          building: loc.building,
          locationCount: 0,
          verifiedCount: 0,
          unverifiedCount: 0,
          latSum: 0,
          lngSum: 0,
          coordCount: 0,
          openCount: 0,
          criticalCount: 0,
          resolvedCount: 0,
          totalCount: 0,
        }
        entry.locationCount += 1
        if (loc.coordinatesVerified && loc.latitude !== null && loc.longitude !== null) {
          entry.verifiedCount += 1
          entry.latSum += loc.latitude
          entry.lngSum += loc.longitude
          entry.coordCount += 1
        } else {
          entry.unverifiedCount += 1
        }
        entry.openCount += loc.openCount
        entry.criticalCount += loc.criticalCount
        entry.resolvedCount += loc.resolvedCount
        entry.totalCount += loc.totalCount
        buildingMap.set(loc.building, entry)
      }

      const buildings = Array.from(buildingMap.values()).map((b) => ({
        building: b.building,
        locationCount: b.locationCount,
        verifiedCount: b.verifiedCount,
        unverifiedCount: b.unverifiedCount,
        centerLatitude: b.coordCount > 0 ? Number((b.latSum / b.coordCount).toFixed(6)) : null,
        centerLongitude: b.coordCount > 0 ? Number((b.lngSum / b.coordCount).toFixed(6)) : null,
        openCount: b.openCount,
        criticalCount: b.criticalCount,
        resolvedCount: b.resolvedCount,
        totalCount: b.totalCount,
      }))

      // Privacy-safe report payload: never expose reporter identity, emails, qrToken, or internal notes
      const safeReports = reports.map((r) => ({
        id: r.id,
        ticketNo: r.ticketNo,
        summary: r.description.length > 140 ? `${r.description.slice(0, 137)}...` : r.description,
        priority: r.priority,
        status: r.status,
        createdAt: r.createdAt,
        dueAt: r.dueAt,
        resolvedAt: r.resolvedAt,
        category: r.category,
        location: r.location,
        isOwnReport: r.reporterId === user.id,
        isAssignedToMe: r.assigneeId === user.id,
        canOpenDetail: user.role !== 'REPORTER' || r.reporterId === user.id,
      }))

      const summary = {
        totalLocations: enrichedLocations.length,
        verifiedLocations: enrichedLocations.filter((l) => l.coordinatesVerified).length,
        unverifiedLocations: enrichedLocations.filter((l) => !l.coordinatesVerified).length,
        totalBuildings: buildings.length,
        openReports: safeReports.filter((r) => OPEN_STATUSES.includes(r.status)).length,
        criticalReports: safeReports.filter(
          (r) => OPEN_STATUSES.includes(r.status) && r.priority === 'CRITICAL'
        ).length,
        resolvedReports: safeReports.filter((r) => RESOLVED_STATUSES.includes(r.status)).length,
        totalMatchingReports,
      }

      return apiSuccess({
        locations: enrichedLocations,
        buildings,
        reports: safeReports,
        categories,
        summary,
        canManageCoordinates: user.role === 'SUPER_ADMIN',
      })
    } catch (err) {
      console.error('[GET /api/v1/map] error', err)
      return Errors.internal()
    }
  })
}
