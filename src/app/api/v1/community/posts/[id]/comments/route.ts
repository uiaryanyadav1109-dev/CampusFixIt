import { withAuth, apiSuccess, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { addMockCommunityComment } from '@/lib/community-mock-store'
import { createNotification } from '@/server/notifications'
import { z } from 'zod'

const createCommentSchema = z.object({
  body: z.string().min(1, 'Comment cannot be empty').max(1000).trim(),
  parentId: z.string().optional().nullable(),
})

/**
 * POST /api/v1/community/posts/:id/comments
 * Adds a top-level comment or threaded reply
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id: postId } = await params
      const json = await request.json()
      const parsed = createCommentSchema.safeParse(json)

      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      try {
        const post = await db.communityPost.findUnique({ where: { id: postId } })
        if (!post) return Errors.notFound('Post')
        if (post.status !== 'ACTIVE' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
          return Errors.notFound('Post')
        }

        if (post.isLocked && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
          return apiError(403, 'FORBIDDEN', 'This discussion has been locked by an administrator')
        }

        if (parsed.data.parentId) {
          const parentComment = await db.postComment.findFirst({
            where: { id: parsed.data.parentId, postId, status: 'ACTIVE' },
            select: { id: true },
          })
          if (!parentComment) {
            return apiError(400, 'VALIDATION_ERROR', 'Parent comment does not exist on this post')
          }
        }

        const comment = await db.postComment.create({
          data: {
            postId,
            authorId: user.id,
            body: parsed.data.body,
            parentId: parsed.data.parentId || null,
          },
          include: {
            author: { select: { id: true, name: true, role: true } },
          },
        })

        if (post.authorId !== user.id) {
          await createNotification({
            userId: post.authorId,
            category: 'COMMUNITY',
            type: parsed.data.parentId ? 'COMMUNITY_REPLY' : 'COMMUNITY_COMMENT',
            title: parsed.data.parentId
              ? `New reply on "${post.title}"`
              : `New comment on "${post.title}"`,
            message: parsed.data.body.slice(0, 140),
            entityType: 'CommunityPost',
            entityId: post.id,
            href: `/community/${post.id}`,
          })
        }

        return apiCreated(comment)
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn(`[POST /api/v1/community/posts/${postId}/comments] Explicit development DEMO_MODE active`)
          const comment = addMockCommunityComment(
            postId,
            { id: user.id, name: user.name || 'Campus Student', role: user.role },
            parsed.data.body,
            parsed.data.parentId
          )
          if (!comment) return Errors.notFound('Post')
          return apiCreated(comment)
        }
        console.error(`[POST /api/v1/community/posts/${postId}/comments] Database comment error:`, dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[POST /api/v1/community/posts/:id/comments] error', err)
      return Errors.internal()
    }
  })
}
