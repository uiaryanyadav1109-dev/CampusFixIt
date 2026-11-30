import { db } from "@/lib/db"
import { withAuth, Errors } from "@/lib/api"

export async function GET() {
  return withAuth(async (user) => {
    const data = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        campusId: true,
        role: true,
        createdAt: true,
        department: { select: { name: true } },
        settings: true,
        reportsCreated: {
          select: {
            ticketNo: true,
            status: true,
            priority: true,
            description: true,
            createdAt: true,
          },
        },
        communityPosts: {
          select: {
            id: true,
            title: true,
            category: true,
            building: true,
            createdAt: true,
          },
        },
      },
    })

    if (!data) {
      return Errors.notFound("User")
    }

    return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), account: data }, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="campusfixit-my-data.json"',
      },
    })
  })
}
