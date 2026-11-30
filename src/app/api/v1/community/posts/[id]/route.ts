import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { getSignedDownloadUrl } from '@/lib/storage'
import { getMockCommunityPostById } from '@/lib/community-mock-store'
import { z } from 'zod'

const updatePostSchema = z.object({
  title: z.string().min(5).max(150).trim().optional(),
  description: z.string().min(10).max(3000).trim().optional(),
  category: z.string().optional(),
  building: z.string().optional(),
  locationDetails: z.string().optional().nullable(),
  isPinned: z.boolean().optional(),
  isLocked: z.boolean().optional(),
  status: z.enum(['ACTIVE', 'HIDDEN', 'REMOVED']).optional(),
  officialResponse: z.string().max(2000).optional().nullable(),
})

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      try {
        const post = await db.communityPost.findUnique({
        where: { id },
        include: {
          author: { select: { id: true, name: true, role: true, department: { select: { name: true } } } },
          attachments: true,
          linkedReport: {
            select: {
              id: true,
              ticketNo: true,
              status: true,
              priority: true,
              dueAt: true,
              resolvedAt: true,
              closedAt: true,
              category: { select: { name: true } },
              location: { select: { building: true, room: true } },
            },
          },
          comments: {
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'asc' },
            include: {
              author: { select: { id: true, name: true, role: true } },
              replies: {
                where: { status: 'ACTIVE' },
                orderBy: { createdAt: 'asc' },
                include: { author: { select: { id: true, name: true, role: true } } },
              },
            },
          },
          likes: {
            where: { userId: user.id },
            select: { id: true },
          },
          _count: { select: { likes: true, comments: true } },
        },
      })

      if (!post) return Errors.notFound('Post')
      if (post.status !== 'ACTIVE' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.notFound('Post')
      }

      // Resolve signed media
      const attachmentsWithUrls = await Promise.all(
        post.attachments.map(async (att) => {
          try {
            const url = await getSignedDownloadUrl(att.key)
            return { ...att, url }
          } catch {
            return { ...att, url: '' }
          }
        })
      )

      // Filter top-level comments only (replies are nested)
      const topLevelComments = post.comments.filter((c) => !c.parentId)

      return apiSuccess({
        ...post,
        attachments: attachmentsWithUrls,
        comments: topLevelComments,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        isLikedByMe: post.likes.length > 0,
        canModerate: user.role === 'ADMIN' || user.role === 'SUPER_ADMIN',
        canEdit: post.authorId === user.id || user.role === 'SUPER_ADMIN',
      })
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn(`[GET /api/v1/community/posts/${id}] Explicit development DEMO_MODE active`)
          const mockPost = getMockCommunityPostById(id, user.id, user.role)
          if (!mockPost) return Errors.notFound('Post')
          return apiSuccess(mockPost)
        }
        console.error(`[GET /api/v1/community/posts/${id}] Database query error:`, dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[GET /api/v1/community/posts/:id] error', err)
      return Errors.internal()
    }
  })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      const json = await request.json()
      const parsed = updatePostSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const post = await db.communityPost.findUnique({ where: { id } })
      if (!post) return Errors.notFound('Post')
      if (post.status !== 'ACTIVE' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.notFound('Post')
      }

      const isAuthor = post.authorId === user.id
      const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

      // Check moderation permissions
      if (
        (parsed.data.isPinned !== undefined ||
          parsed.data.isLocked !== undefined ||
          parsed.data.officialResponse !== undefined ||
          parsed.data.status !== undefined) &&
        !isAdmin
      ) {
        return Errors.forbidden()
      }

      if (!isAuthor && !isAdmin) {
        return Errors.forbidden()
      }

      const updated = await db.communityPost.update({
        where: { id },
        data: parsed.data,
      })

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/community/posts/:id] error', err)
      return Errors.internal()
    }
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      const post = await db.communityPost.findUnique({ where: { id } })
      if (!post) return Errors.notFound('Post')
      if (post.status !== 'ACTIVE' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.notFound('Post')
      }

      const isAuthor = post.authorId === user.id
      const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

      if (!isAuthor && !isAdmin) {
        return Errors.forbidden()
      }

      await db.communityPost.delete({ where: { id } })
      return apiSuccess({ message: 'Post deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/community/posts/:id] error', err)
      return Errors.internal()
    }
  })
}
