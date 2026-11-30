import { NextRequest } from "next/server"
import { z } from "zod"
import { withAuth, apiSuccess, apiError, fromZodError } from "@/lib/api"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { findDuplicateCandidates } from "@/server/duplicate-detection"

const duplicateCheckSchema = z.object({
  categoryId: z.string().max(100).optional().nullable(),
  categoryName: z.string().max(100).optional().nullable(),
  building: z.string().max(120).optional().nullable(),
  floor: z.string().max(80).optional().nullable(),
  room: z.string().max(80).optional().nullable(),
  title: z.string().max(150).optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
})

export async function POST(request: NextRequest) {
  return withAuth(async (user) => {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`dup-check:${user.id}:${ip}`, 60, 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many duplicate check requests.")
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = duplicateCheckSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const matches = await findDuplicateCandidates(parsed.data, user)
    return apiSuccess({ matches })
  })
}
