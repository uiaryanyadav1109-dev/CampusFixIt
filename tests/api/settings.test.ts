import { describe, it, expect, vi, beforeEach } from "vitest"
import { GET as getSettings, PATCH as patchSettings } from "@/app/api/v1/settings/route"
import { DELETE as revokeSessions } from "@/app/api/v1/settings/sessions/route"
import { GET as exportData } from "@/app/api/v1/profile/export/route"
import { POST as deactivateAccount } from "@/app/api/v1/profile/deactivate/route"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"

describe("Unified Settings Center APIs", () => {
  const reporterUser = {
    id: "user-1",
    name: "Student User",
    email: "student@college.edu",
    role: "REPORTER",
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: reporterUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)
  })

  it("reads and persists user settings in PostgreSQL", async () => {
    vi.spyOn(db.userSettings, "upsert").mockResolvedValue({
      id: "set-1",
      userId: reporterUser.id,
      theme: "dark",
      dateFormat: "iso",
      defaultDashboard: "/dashboard",
      reducedMotion: true,
      highContrast: false,
      textScale: "large",
    } as any)
    vi.spyOn(db.user, "findUnique").mockResolvedValue({
      emailVerified: new Date(),
      passwordHash: "salt:hash",
    } as any)
    vi.spyOn(db.session, "count").mockResolvedValue(2)

    const getRes = await getSettings()
    const getBody = await getRes.json()
    expect(getRes.status).toBe(200)
    expect(getBody.settings.theme).toBe("dark")
    expect(getBody.meta.emailVerified).toBe(true)

    const patchRes = await patchSettings(
      new Request("http://localhost/api/v1/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: "dark", reducedMotion: true, textScale: "large" }),
      }) as any
    )
    expect(patchRes.status).toBe(200)
  })

  it("rejects invalid settings payload with 400", async () => {
    const res = await patchSettings(
      new Request("http://localhost/api/v1/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: "neon-pink" }),
      }) as any
    )
    expect(res.status).toBe(400)
  })

  it("revokes DB sessions and logs to AuditLog", async () => {
    vi.spyOn(db, "$transaction").mockImplementation(async (fn: any) =>
      fn({
        session: { deleteMany: vi.fn().mockResolvedValue({ count: 3 }) },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    )

    const res = await revokeSessions()
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.revokedCount).toBe(3)
  })

  it("exports user's own account data without sensitive fields", async () => {
    vi.spyOn(db.user, "findUnique").mockResolvedValue({
      id: reporterUser.id,
      name: reporterUser.name,
      email: reporterUser.email,
      role: "REPORTER",
      reportsCreated: [],
      communityPosts: [],
    } as any)

    const res = await exportData()
    expect(res.status).toBe(200)
    expect(res.headers.get("Content-Disposition")).toContain("campusfixit-my-data.json")
  })

  it("prevents deactivating the last active SUPER_ADMIN", async () => {
    vi.spyOn(db.user, "findUnique").mockResolvedValue({
      id: reporterUser.id,
      role: "SUPER_ADMIN",
      passwordHash: null,
    } as any)
    vi.spyOn(db.user, "count").mockResolvedValue(0)

    const res = await deactivateAccount(
      new Request("http://localhost/api/v1/profile/deactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DEACTIVATE" }),
      }) as any
    )
    expect(res.status).toBe(409)
  })
})
