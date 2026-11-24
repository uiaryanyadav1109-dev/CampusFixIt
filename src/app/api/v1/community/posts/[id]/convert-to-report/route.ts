import { withAuth, apiSuccess, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { generateTicketNumber } from '@/server/ticket'
import { z } from 'zod'

const convertSchema = z.object({
  floor: z.string().default('Ground Floor'),
  room: z.string().default('Main Area'),
  priority: z.enum(['NORMAL', 'HIGH', 'CRITICAL']).default('NORMAL'),
})

/**
 * POST /api/v1/community/posts/:id/convert-to-report
 * Converts an active community post into an official maintenance report,
 * reusing the post title, description, category, building, and genuine uploaded attachments.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id: postId } = await params
      const json = await request.json().catch(() => ({}))
      const parsed = convertSchema.safeParse(json)

      const post = await db.communityPost.findUnique({
        where: { id: postId },
        include: {
          attachments: true,
          linkedReport: true,
        },
      })

      if (!post) return Errors.notFound('Post')

      if (post.linkedReport) {
        return apiError(
          409,
          'CONFLICT',
          `This community post has already been converted to ticket ${post.linkedReport.ticketNo}`
        )
      }

      // 1. Resolve or create Location
      const building = post.building
      const floor = parsed.success ? parsed.data.floor : 'Ground Floor'
      const room = parsed.success ? parsed.data.room : post.locationDetails || 'Main Area'

      let location = await db.location.findFirst({
        where: { building, floor, room },
      })
      if (!location) {
        location = await db.location.create({
          data: { building, floor, room },
        })
      }

      // 2. Resolve Category
      let category = await db.category.findFirst({
        where: { name: { equals: post.category, mode: 'insensitive' } },
      })
      if (!category) {
        category = await db.category.findFirst({ where: { isActive: true } })
        if (!category) {
          category = await db.category.create({
            data: { name: post.category, defaultPriority: 'NORMAL' },
          })
        }
      }

      // 3. Generate ticket number
      const ticketNo = await generateTicketNumber()

      // 4. Create official Report and link in transaction
      const createdReport = await db.$transaction(async (tx) => {
        const report = await tx.report.create({
          data: {
            ticketNo,
            reporterId: user.id,
            categoryId: category!.id,
            locationId: location!.id,
            departmentId: category!.defaultDepartmentId,
            description: `[From Community Post: "${post.title}"]\n\n${post.description}`,
            priority: parsed.success ? parsed.data.priority : 'NORMAL',
            status: 'SUBMITTED',
            media: {
              create: post.attachments.map((att) => ({
                key: att.key,
                kind: 'BEFORE',
                mimeType: att.mimeType,
                sizeBytes: att.sizeBytes,
                uploadedById: user.id,
              })),
            },
          },
        })

        // Link post to the report
        await tx.communityPost.update({
          where: { id: post.id },
          data: { linkedReportId: report.id },
        })

        // Record StatusHistory
        await tx.statusHistory.create({
          data: {
            reportId: report.id,
            fromStatus: null,
            toStatus: 'SUBMITTED',
            changedById: user.id,
            note: `Converted from Community Post: ${post.title}`,
          },
        })

        return report
      })

      return apiCreated({
        reportId: createdReport.id,
        ticketNo: createdReport.ticketNo,
        status: createdReport.status,
      })
    } catch (err) {
      console.error('[POST /api/v1/community/posts/:id/convert-to-report] error', err)
      return Errors.internal()
    }
  })
}
