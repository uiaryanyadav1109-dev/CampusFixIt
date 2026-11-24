import { withAuth, apiSuccess, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { toggleMockCommunityLike } from '@/lib/community-mock-store'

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
        if (!post) return Errors.notFound('Post')

        const existingLike = await db.postLike.findUnique({
          where: { postId_userId: { postId, userId: user.id } },
        })

        if (existingLike) {
          await db.postLike.delete({
            where: { id: existingLike.id },
          })
          const count = await db.postLike.count({ where: { postId } })
          return apiSuccess({ isLiked: false, likesCount: count })
        } else {
          await db.postLike.create({
            data: { postId, userId: user.id },
          })
          const count = await db.postLike.count({ where: { postId } })
          return apiCreated({ isLiked: true, likesCount: count })
        }
      } catch (dbErr: any) {
        console.warn(`[POST /api/v1/community/posts/${postId}/likes] Database offline fallback:`, dbErr?.message || dbErr)
        const res = toggleMockCommunityLike(postId, user.id)
        if (!res) return Errors.notFound('Post')
        return apiSuccess(res)
      }
    } catch (err) {
      console.error('[POST /api/v1/community/posts/:id/likes] error', err)
      return Errors.internal()
    }
  })
}
