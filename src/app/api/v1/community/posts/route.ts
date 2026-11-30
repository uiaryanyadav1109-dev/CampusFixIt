import { withAuth, apiSuccess, apiCreated, apiError, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { getSignedDownloadUrl, verifyStorageKeyOwner, getLocalFile } from '@/lib/storage'
import { getMockCommunityPosts, addMockCommunityPost } from '@/lib/community-mock-store'
import { z } from 'zod'

const createPostSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(150).trim(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(3000).trim(),
  category: z.string().min(1, 'Category is required'),
  building: z.string().min(1, 'Building is required').max(100).trim(),
  locationDetails: z.string().max(200).optional().nullable(),
  mediaKeys: z.array(z.string()).max(5, 'Maximum 5 photos allowed').default([]),
})

/**
 * GET /api/v1/community/posts
 * Paginated feed with filter by category, building, and sort option
 */
export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      const { searchParams } = new URL(request.url)
      const { page, pageSize, skip } = paginationParams(searchParams)
      const category = searchParams.get('category')
      const building = searchParams.get('building')
      const sort = searchParams.get('sort') || 'latest'
      const search = searchParams.get('q')

      const where: any = {
        status: { in: ['ACTIVE'] },
      }

      // Admins can see hidden posts
      if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
        where.status = { in: ['ACTIVE', 'HIDDEN'] }
      }

      if (category && category !== 'ALL') {
        where.category = { equals: category, mode: 'insensitive' }
      }

      if (building && building !== 'ALL') {
        where.building = { equals: building, mode: 'insensitive' }
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ]
      }

      let orderBy: any = [{ isPinned: 'desc' }, { createdAt: 'desc' }]
      if (sort === 'discussed') {
        orderBy = [{ comments: { _count: 'desc' } }, { createdAt: 'desc' }]
      } else if (sort === 'acknowledged') {
        orderBy = [{ likes: { _count: 'desc' } }, { createdAt: 'desc' }]
      }

      try {
        const [posts, total] = await Promise.all([
          db.communityPost.findMany({
            where,
            skip,
            take: pageSize,
            orderBy,
            include: {
              author: { select: { id: true, name: true, role: true, department: { select: { name: true } } } },
              attachments: true,
              linkedReport: { select: { id: true, ticketNo: true, status: true, priority: true } },
              _count: {
                select: {
                  comments: { where: { status: 'ACTIVE' } },
                  likes: true,
                },
              },
              likes: {
                where: { userId: user.id },
                select: { id: true },
              },
            },
          }),
          db.communityPost.count({ where }),
        ])

        // Resolve signed download URLs for genuine post attachments
        const enrichedPosts = await Promise.all(
          posts.map(async (post) => {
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

            return {
              id: post.id,
              title: post.title,
              description: post.description,
              category: post.category,
              building: post.building,
              locationDetails: post.locationDetails,
              isPinned: post.isPinned,
              isLocked: post.isLocked,
              status: post.status,
              officialResponse: post.officialResponse,
              createdAt: post.createdAt.toISOString(),
              updatedAt: post.updatedAt.toISOString(),
              author: post.author,
              attachments: attachmentsWithUrls,
              linkedReport: post.linkedReport,
              commentsCount: post._count.comments,
              likesCount: post._count.likes,
              isLikedByMe: post.likes.length > 0,
              canModerate: user.role === 'ADMIN' || user.role === 'SUPER_ADMIN',
              canEdit: post.authorId === user.id || user.role === 'SUPER_ADMIN',
            }
          })
        )

        return apiSuccess({
          items: enrichedPosts,
          page,
          pageSize,
          total,
        })
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn('[GET /api/v1/community/posts] Explicit development DEMO_MODE active')
          const mockItems = getMockCommunityPosts({
            category,
            building,
            sort,
            q: search,
            userRole: user.role,
            currentUserId: user.id,
          })
          return apiSuccess({
            items: mockItems,
            page: 1,
            pageSize: mockItems.length,
            total: mockItems.length,
            isOfflineFallback: true,
          })
        }
        console.error('[GET /api/v1/community/posts] Database error querying discussions:', dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[GET /api/v1/community/posts] error', err)
      return Errors.internal()
    }
  })
}

/**
 * POST /api/v1/community/posts
 * Publishes a new genuine community post
 */
export async function POST(request: Request) {
  return withAuth(async (user) => {
    try {
      const json = await request.json()
      const parsed = createPostSchema.safeParse(json)

      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const { title, description, category, building, locationDetails, mediaKeys } = parsed.data

      // Validate media ownership and limit
      if (mediaKeys && mediaKeys.length > 0) {
        if (mediaKeys.length > 5) {
          return apiError(400, 'VALIDATION_ERROR', 'Maximum 5 photos allowed')
        }
        for (const key of mediaKeys) {
          if (!verifyStorageKeyOwner(user.id, key)) {
            return Errors.forbidden()
          }
        }
      }

      try {
        const post = await db.communityPost.create({
          data: {
            authorId: user.id,
            title,
            description,
            category,
            building,
            locationDetails,
            attachments: {
              create: mediaKeys.map((key) => {
                const local = getLocalFile(key)
                const detectedMime = local?.mimeType || (key.endsWith('.png') ? 'image/png' : key.endsWith('.webp') ? 'image/webp' : 'image/jpeg')
                const detectedSize = local?.size || (1024 * 500)

                return {
                  key,
                  mimeType: detectedMime,
                  sizeBytes: detectedSize,
                }
              }),
            },
          },
          include: {
            author: { select: { id: true, name: true, role: true } },
            attachments: true,
          },
        })

        return apiCreated(post)
      } catch (dbErr: any) {
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          console.warn('[POST /api/v1/community/posts] Explicit development DEMO_MODE active')
          const mockPost = addMockCommunityPost({
            title,
            description,
            category,
            building,
            locationDetails: locationDetails || null,
            mediaKeys,
            author: {
              id: user.id,
              name: user.name || 'Campus Student',
              role: user.role,
              department: { name: 'Campus Community' },
            },
          })
          return apiCreated(mockPost)
        }
        console.error('[POST /api/v1/community/posts] Database error inserting post:', dbErr)
        return Errors.internal()
      }
    } catch (err) {
      console.error('[POST /api/v1/community/posts] error', err)
      return Errors.internal()
    }
  })
}
