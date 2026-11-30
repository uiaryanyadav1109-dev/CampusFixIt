import type { Prisma } from '@prisma/client'
import { withAuth, apiSuccess, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { isOverdue } from '@/lib/sla'

/**
 * GET /api/v1/analytics
 * Computes live operational metrics from real database records:
 * - Status counts (submitted, verified, assigned, in_progress, resolved, closed, rejected)
 * - Resolution rate & average resolution time (hours)
 * - Breakdown by category, department, building, and priority
 * - Monthly trends (last 6 months)
 * - Overdue count based on SLA rules
 *
 * Supports date filtering (?from=YYYY-MM-DD&to=YYYY-MM-DD) and departmentId.
 */
export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { searchParams } = new URL(request.url)
      const fromParam = searchParams.get('from')
      const toParam = searchParams.get('to')
      const departmentParam = searchParams.get('departmentId')

      const where: Prisma.ReportWhereInput = {}

      // Department scope: ADMIN is restricted to own department
      if (user.role === 'ADMIN') {
        if (!user.departmentId) return Errors.forbidden()
        where.departmentId = user.departmentId
      } else if (departmentParam) {
        where.departmentId = departmentParam
      }

      // Date range filter
      if (fromParam || toParam) {
        where.createdAt = {}
        if (fromParam) where.createdAt.gte = new Date(fromParam)
        if (toParam) where.createdAt.lte = new Date(toParam)
      }

      // Fetch reports with relations
      const reports = await db.report.findMany({
        where,
        select: {
          id: true,
          status: true,
          priority: true,
          createdAt: true,
          resolvedAt: true,
          dueAt: true,
          departmentId: true,
          category: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
          location: { select: { building: true } },
        },
      })

      const totalReports = reports.length

      // Status aggregation
      const statusCounts = {
        SUBMITTED: 0,
        VERIFIED: 0,
        ASSIGNED: 0,
        IN_PROGRESS: 0,
        RESOLVED: 0,
        CLOSED: 0,
        REJECTED: 0,
      }

      let totalResolutionTimeHours = 0
      let resolvedCountForAvg = 0
      let overdueCount = 0

      // Priority distribution
      const priorityCounts = {
        CRITICAL: 0,
        HIGH: 0,
        NORMAL: 0,
        LOW: 0,
      }

      // Breakdown by Category
      const categoryMap = new Map<string, number>()

      // Breakdown by Department
      const departmentMap = new Map<string, number>()

      // Breakdown by Building
      const buildingMap = new Map<string, number>()

      // Monthly Trend (format: YYYY-MM)
      const monthlyTrendMap = new Map<string, { submitted: number; resolved: number }>()

      for (const r of reports) {
        // Status
        if (statusCounts[r.status as keyof typeof statusCounts] !== undefined) {
          statusCounts[r.status as keyof typeof statusCounts]++
        }

        // Priority
        if (priorityCounts[r.priority as keyof typeof priorityCounts] !== undefined) {
          priorityCounts[r.priority as keyof typeof priorityCounts]++
        }

        // Overdue
        if (isOverdue(r.dueAt, r.status)) {
          overdueCount++
        }

        // Resolution Time
        if (r.resolvedAt && r.createdAt) {
          const diffMs = r.resolvedAt.getTime() - r.createdAt.getTime()
          const hours = diffMs / (1000 * 60 * 60)
          if (hours >= 0) {
            totalResolutionTimeHours += hours
            resolvedCountForAvg++
          }
        }

        // Category
        const catName = r.category?.name || 'Uncategorized'
        categoryMap.set(catName, (categoryMap.get(catName) || 0) + 1)

        // Department
        const deptName = r.department?.name || 'Unassigned Dept'
        departmentMap.set(deptName, (departmentMap.get(deptName) || 0) + 1)

        // Building
        const buildingName = r.location?.building || 'Main Campus'
        buildingMap.set(buildingName, (buildingMap.get(buildingName) || 0) + 1)

        // Monthly trends
        const monthKey = r.createdAt.toISOString().slice(0, 7) // "YYYY-MM"
        if (!monthlyTrendMap.has(monthKey)) {
          monthlyTrendMap.set(monthKey, { submitted: 0, resolved: 0 })
        }
        const trend = monthlyTrendMap.get(monthKey)!
        trend.submitted++
        if (r.resolvedAt) {
          const resolvedMonthKey = r.resolvedAt.toISOString().slice(0, 7)
          if (!monthlyTrendMap.has(resolvedMonthKey)) {
            monthlyTrendMap.set(resolvedMonthKey, { submitted: 0, resolved: 0 })
          }
          monthlyTrendMap.get(resolvedMonthKey)!.resolved++
        }
      }

      // Calculations
      const resolvedOrClosed = statusCounts.RESOLVED + statusCounts.CLOSED
      const resolutionRate = totalReports > 0 ? Math.round((resolvedOrClosed / totalReports) * 100) : 0
      const avgResolutionTimeHours =
        resolvedCountForAvg > 0 ? Math.round((totalResolutionTimeHours / resolvedCountForAvg) * 10) / 10 : null

      // Formatted Arrays for Recharts
      const statusData = [
        { name: 'Submitted', count: statusCounts.SUBMITTED, fill: '#68746B' },
        { name: 'Verified', count: statusCounts.VERIFIED, fill: '#26734D' },
        { name: 'Assigned', count: statusCounts.ASSIGNED, fill: '#5685A5' },
        { name: 'In Progress', count: statusCounts.IN_PROGRESS, fill: '#C18A32' },
        { name: 'Resolved', count: statusCounts.RESOLVED, fill: '#26845A' },
        { name: 'Closed', count: statusCounts.CLOSED, fill: '#4A564D' },
        { name: 'Rejected', count: statusCounts.REJECTED, fill: '#CC514D' },
      ]

      const categoryData = Array.from(categoryMap.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count)

      const departmentData = Array.from(departmentMap.entries())
        .map(([department, count]) => ({ department, count }))
        .sort((a, b) => b.count - a.count)

      const buildingData = Array.from(buildingMap.entries())
        .map(([building, count]) => ({ building, count }))
        .sort((a, b) => b.count - a.count)

      const monthlyTrendData = Array.from(monthlyTrendMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, stats]) => ({
          month,
          submitted: stats.submitted,
          resolved: stats.resolved,
        }))

      const priorityData = [
        { priority: 'Critical', count: priorityCounts.CRITICAL, fill: '#CC514D' },
        { priority: 'High', count: priorityCounts.HIGH, fill: '#C18A32' },
        { priority: 'Normal', count: priorityCounts.NORMAL, fill: '#26734D' },
        { priority: 'Low', count: priorityCounts.LOW, fill: '#A3B18A' },
      ]

      return apiSuccess({
        summary: {
          totalReports,
          pendingVerification: statusCounts.SUBMITTED,
          verifiedReports: statusCounts.VERIFIED,
          assignedReports: statusCounts.ASSIGNED,
          inProgressReports: statusCounts.IN_PROGRESS,
          resolvedReports: statusCounts.RESOLVED,
          closedReports: statusCounts.CLOSED,
          rejectedReports: statusCounts.REJECTED,
          resolutionRate,
          avgResolutionTimeHours,
          overdueReports: overdueCount,
        },
        statusData,
        categoryData,
        departmentData,
        buildingData,
        monthlyTrendData,
        priorityData,
      })
    } catch (err) {
      console.error('[GET /api/v1/analytics] error', err)
      return Errors.internal()
    }
  })
}
