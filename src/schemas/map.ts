import { z } from 'zod'

export const AREA_TYPES = [
  'BUILDING',
  'FACILITY',
  'OUTDOOR',
  'PARKING',
  'PATHWAY',
  'COMMON_AREA',
  'ENTRANCE',
] as const

export type AreaType = (typeof AREA_TYPES)[number]

export const TIME_RANGES = ['24h', '7d', '30d', '90d', 'all'] as const
export type MapTimeRange = (typeof TIME_RANGES)[number]

export const mapQuerySchema = z.object({
  status: z.string().max(120).optional(),
  categoryId: z.string().max(64).optional(),
  building: z.string().max(100).optional(),
  priority: z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW']).optional(),
  timeRange: z.enum(TIME_RANGES).optional(),
  issueType: z.enum(['ALL', 'OPEN', 'CRITICAL', 'RESOLVED']).optional(),
  q: z.string().max(120).optional(),
  verifiedOnly: z.enum(['true', 'false']).optional(),
})

export const updateLocationCoordinatesSchema = z
  .object({
    latitude: z.number().min(-90, 'Latitude must be between -90 and 90').max(90).nullable().optional(),
    longitude: z.number().min(-180, 'Longitude must be between -180 and 180').max(180).nullable().optional(),
    areaType: z.enum(AREA_TYPES).nullable().optional(),
    coordinatesVerified: z.boolean().optional(),
  })
  .refine(
    (data) => {
      const hasLat = data.latitude !== undefined && data.latitude !== null
      const hasLng = data.longitude !== undefined && data.longitude !== null
      return hasLat === hasLng
    },
    { message: 'Both latitude and longitude must be provided together' }
  )
  .refine(
    (data) => {
      if (data.coordinatesVerified === true) {
        return data.latitude !== null && data.latitude !== undefined && data.longitude !== null && data.longitude !== undefined
      }
      return true
    },
    { message: 'Verified coordinates require valid latitude and longitude' }
  )
