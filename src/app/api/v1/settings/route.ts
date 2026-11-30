import { NextRequest } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, apiError, fromZodError } from "@/lib/api"
import { isEmailDeliveryConfigured } from "@/lib/auth"

const updateSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  dateFormat: z.enum(["locale", "iso", "short"]).optional(),
  defaultDashboard: z
    .enum(["/dashboard", "/my-reports", "/community", "/staff/dashboard", "/admin"])
    .optional(),
  reducedMotion: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  textScale: z.enum(["normal", "large"]).optional(),
  inAppNotifications: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  notifyStatusUpdates: z.boolean().optional(),
  notifyAssignments: z.boolean().optional(),
  notifyCommunityReplies: z.boolean().optional(),
  notifySlaEscalations: z.boolean().optional(),
})

export async function GET() {
  return withAuth(async (user) => {
    const [settings, dbUser, sessionCount] = await Promise.all([
      db.userSettings.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      }),
      db.user.findUnique({
        where: { id: user.id },
        select: { emailVerified: true, passwordHash: true },
      }),
      db.session.count({ where: { userId: user.id } }),
    ])

    return apiSuccess({
      settings,
      meta: {
        emailConfigured: isEmailDeliveryConfigured(),
        emailVerified: Boolean(dbUser?.emailVerified),
        hasPassword: Boolean(dbUser?.passwordHash),
        activeDbSessions: sessionCount,
      },
    })
  })
}

export async function PATCH(request: NextRequest) {
  return withAuth(async (user) => {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = updateSettingsSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const updated = await db.userSettings.upsert({
      where: { userId: user.id },
      update: parsed.data,
      create: {
        userId: user.id,
        ...parsed.data,
      },
    })

    return apiSuccess({ settings: updated })
  })
}
