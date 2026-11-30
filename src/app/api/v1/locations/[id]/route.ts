import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { AREA_TYPES } from '@/schemas/map'
import { z } from 'zod'

const updateLocationSchema = z.object({
  building: z.string().min(1).max(100).trim().optional(),
  floor: z.string().min(1).max(50).trim().optional(),
  room: z.string().min(1).max(50).trim().optional(),
  isActive: z.boolean().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  areaType: z.enum(AREA_TYPES).nullable().optional(),
  coordinatesVerified: z.boolean().optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { id } = await params
      const json = await request.json()
      const parsed = updateLocationSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.location.findUnique({ where: { id } })
      if (!existing) return Errors.notFound('Location')

      const nextLat = parsed.data.latitude !== undefined ? parsed.data.latitude : existing.latitude
      const nextLng = parsed.data.longitude !== undefined ? parsed.data.longitude : existing.longitude

      if ((nextLat === null) !== (nextLng === null)) {
        return apiError(400, 'VALIDATION_ERROR', 'Both latitude and longitude must be set together')
      }

      if (parsed.data.coordinatesVerified === true && (nextLat === null || nextLng === null)) {
        return apiError(
          400,
          'VALIDATION_ERROR',
          'Cannot verify coordinates before latitude and longitude are set'
        )
      }

      const clearingCoords = nextLat === null && nextLng === null
      const nextVerified = clearingCoords
        ? false
        : parsed.data.coordinatesVerified !== undefined
          ? parsed.data.coordinatesVerified
          : existing.coordinatesVerified

      const geoTouched =
        parsed.data.latitude !== undefined ||
        parsed.data.longitude !== undefined ||
        parsed.data.areaType !== undefined ||
        parsed.data.coordinatesVerified !== undefined

      const verificationData =
        parsed.data.coordinatesVerified !== undefined || clearingCoords
          ? {
              coordinatesVerified: nextVerified,
              verifiedAt: nextVerified ? new Date() : null,
              verifiedById: nextVerified ? user.id : null,
            }
          : {}

      const updated = await db.$transaction(async (tx) => {
        const loc = await tx.location.update({
          where: { id },
          data: {
            ...parsed.data,
            ...verificationData,
          },
        })

        if (geoTouched) {
          await tx.auditLog.create({
            data: {
              actorId: user.id,
              action: nextVerified ? 'location.coordinates_verified' : 'location.coordinates_updated',
              entity: 'Location',
              entityId: id,
              metadata: {
                building: loc.building,
                floor: loc.floor,
                room: loc.room,
                latitude: loc.latitude,
                longitude: loc.longitude,
                areaType: loc.areaType,
                coordinatesVerified: loc.coordinatesVerified,
              },
            },
          })
        }

        return loc
      })

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/locations/:id] error', err)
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
      if (user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { id } = await params
      const existing = await db.location.findUnique({
        where: { id },
        include: { _count: { select: { reports: true } } },
      })
      if (!existing) return Errors.notFound('Location')

      if (existing._count.reports > 0) {
        return apiError(
          409,
          'CONFLICT',
          `Cannot delete location because it is referenced by ${existing._count.reports} report(s). Deactivate it instead.`
        )
      }

      await db.location.delete({ where: { id } })
      return apiSuccess({ message: 'Location deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/locations/:id] error', err)
      return Errors.internal()
    }
  })
}
