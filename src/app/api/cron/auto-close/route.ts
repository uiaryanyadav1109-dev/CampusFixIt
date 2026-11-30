import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { transitionReport, WorkflowError } from '@/server/workflow'
import { apiError, Errors } from '@/lib/api'

// 48 hours in milliseconds
const AUTO_CLOSE_WINDOW_MS = 48 * 60 * 60 * 1000
const BATCH_SIZE = 50

/**
 * Validates the cron secret from Authorization header or query param.
 * Returns true if valid, false otherwise.
 */
function isCronAuthorized(request: Request): boolean {
  const configuredSecret = env.CRON_SECRET || process.env.CRON_SECRET
  if (!configuredSecret) {
    // If no CRON_SECRET is configured, cron endpoints must never be publicly triggered
    return false
  }

  // Check Authorization: Bearer <secret>
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    if (token === configuredSecret) {
      return true
    }
  }

  // Also check x-cron-secret header for serverless schedulers
  const cronHeader = request.headers.get('x-cron-secret')
  if (cronHeader === configuredSecret) {
    return true
  }

  // Check URL query param ?key=<secret> or ?secret=<secret>
  const { searchParams } = new URL(request.url)
  const querySecret = searchParams.get('key') || searchParams.get('secret')
  if (querySecret === configuredSecret) {
    return true
  }

  return false
}

/**
 * POST /api/cron/auto-close
 *
 * Automatic Ticket Closure (T-028)
 * Reports in RESOLVED status become CLOSED after 48 hours from their valid resolution timestamp,
 * provided they have not been reopened or otherwise changed.
 *
 * Security:
 * - Protected by CRON_SECRET.
 * - Rejects unauthenticated/public invocations with 401 UNAUTHENTICATED.
 *
 * Concurrency & Batching:
 * - Scans reports in batches of 50.
 * - Atomically locks each row or verifies state inside transitionReport() transaction.
 * - Records StatusHistory and AuditLog for every closed ticket.
 * - Returns scanned, closed, skipped, and failed metrics.
 */
export async function POST(request: Request) {
  try {
    if (!isCronAuthorized(request)) {
      return apiError(401, 'UNAUTHENTICATED', 'Invalid or missing cron secret')
    }

    const now = new Date()
    const thresholdDate = new Date(now.getTime() - AUTO_CLOSE_WINDOW_MS)

    // Find candidate reports that are RESOLVED with resolvedAt <= (now - 48h)
    const candidates = await db.report.findMany({
      where: {
        status: 'RESOLVED',
        resolvedAt: {
          lte: thresholdDate,
        },
      },
      take: BATCH_SIZE,
      orderBy: {
        resolvedAt: 'asc',
      },
      select: {
        id: true,
        ticketNo: true,
        status: true,
        resolvedAt: true,
      },
    })

    const summary = {
      timestamp: now.toISOString(),
      scanned: candidates.length,
      closed: 0,
      skipped: 0,
      failed: 0,
      details: [] as Array<{
        ticketNo: string
        id: string
        status: 'CLOSED' | 'SKIPPED' | 'FAILED'
        reason?: string
      }>,
    }

    for (const candidate of candidates) {
      try {
        // Double check: status must still be RESOLVED
        if (candidate.status !== 'RESOLVED' || !candidate.resolvedAt) {
          summary.skipped++
          summary.details.push({
            ticketNo: candidate.ticketNo,
            id: candidate.id,
            status: 'SKIPPED',
            reason: 'Report status is no longer RESOLVED or resolvedAt is missing',
          })
          continue
        }

        // Verify elapsed time strictly >= 48 hours
        const elapsedMs = now.getTime() - new Date(candidate.resolvedAt).getTime()
        if (elapsedMs < AUTO_CLOSE_WINDOW_MS) {
          summary.skipped++
          summary.details.push({
            ticketNo: candidate.ticketNo,
            id: candidate.id,
            status: 'SKIPPED',
            reason: 'Resolved duration is under 48 hours',
          })
          continue
        }

        // Execute status transition through workflow engine with actor=null (system)
        await transitionReport({
          reportId: candidate.id,
          toStatus: 'CLOSED',
          actor: null,
          note: 'Automatically closed by system after 48 hours in resolved status',
        })

        summary.closed++
        summary.details.push({
          ticketNo: candidate.ticketNo,
          id: candidate.id,
          status: 'CLOSED',
        })
      } catch (err) {
        summary.failed++
        const errorMessage = err instanceof WorkflowError ? err.message : String(err)
        console.error(`[auto-close] Failed to close report ${candidate.ticketNo}:`, err)
        summary.details.push({
          ticketNo: candidate.ticketNo,
          id: candidate.id,
          status: 'FAILED',
          reason: errorMessage,
        })
      }
    }

    return NextResponse.json(
      {
        success: true,
        summary,
      },
      { status: 200 }
    )
  } catch (err) {
    console.error('[POST /api/cron/auto-close] unexpected error:', err)
    return Errors.internal()
  }
}

/**
 * GET /api/cron/auto-close
 * Also supports GET for schedulers that trigger via standard HTTP GET.
 */
export async function GET(request: Request) {
  return POST(request)
}
