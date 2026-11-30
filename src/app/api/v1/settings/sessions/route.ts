import { db } from "@/lib/db"
import { withAuth, apiSuccess } from "@/lib/api"

export async function DELETE() {
  return withAuth(async (user) => {
    const result = await db.$transaction(async (tx) => {
      const deleted = await tx.session.deleteMany({
        where: { userId: user.id },
      })

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "user.sessions_revoked",
          entity: "User",
          entityId: user.id,
          metadata: { deletedDbSessions: deleted.count },
        },
      })

      return deleted.count
    })

    return apiSuccess({ revokedCount: result })
  })
}
