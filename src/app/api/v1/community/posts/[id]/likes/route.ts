import { withAuth, apiSuccess, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { toggleMockCommunityLike } from '@/lib/community-mock-store'
import { createNotification } from '@/server/notifications'

/**
 * POST /api/v1/community/posts/:id/likes
 * Toggles like/acknowledgement atomically
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id: postId } = await params
      try {
        const post = await db.communityPost.findUnique({ where: { id: postId } })
        if (!post || post.status !== 'ACTIVE') return Errors.notFound('Post')

        const result = await db.$transaction(async (tx) => {
          const existingLike = await tx.postLike.findUnique({
            where: { postId_userId: { postId, userId: user.id } },
          })

          if (existingLike) {
            await tx.postLike.delete({ where: { id: existingLike.id } })
            const count = await tx.postLike.count({ where: { postId } })
            return { isLiked: false, likesCount: count }
          }

          await tx.postLike.create({ data: { postId, userId: user.id } })
          const count = await tx.postLike.count({ where: { postId } })
          return { isLiked: true, likesCount: count }
        })

        if (result.isLiked && post.authorId !== user.id) {
          await createNotification({
            userId: post.authorId,
            category: 'COMMUNITY',
            type: 'COMMUNITY_LIKE',
            title: `${user.name || 'Someone'} liked your post`,
            message: post.title,
            entityType: 'CommunityPost',
            entityId: post.id,
            href: `/community/${post.id}`,
            groupKey: `like:${post.id}:${user.id}`,
          })
        }

        return result.isLiked ? apiCreated(result) : apiSuccess(result)
      } catch (dbErr: unknown) {
        // Handle concurrent duplicate-like unique constraint cleanly
        if (typeof dbErr === 'object' && dbErr !== null && 'code' in dbErr && (dbErr as { code?: string }).code === 'P2002') {
          const count = await db.postLike.count({ where: { postId } })
          return apiSuccess({ isLiked: true, likesCount: count })
        }
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn(`[POST /api/v1/community/posts/${postId}/likes] Explicit development DEMO_MODE active`)
          const res = toggleMockCommunityLike(postId, user.id)
          if (!res) return Errors.notFound('Post')
          return apiSuccess(res)
        }
        console.error(`[POST /api/v1/community/posts/${postId}/likes] Database like error:`, dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[POST /api/v1/community/posts/:id/likes] error', err)
      return Errors.internal()
    }
  })
}
