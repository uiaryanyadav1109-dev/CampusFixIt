import { describe, it, expect, vi, beforeEach } from "vitest"
import { NextRequest } from "next/server"
import { POST as uploadFilePost, GET as uploadFileGet } from "@/app/api/v1/uploads/file/route"
import { POST as attachMediaPost } from "@/app/api/v1/reports/[id]/media/route"
import { GET as listReportsGet } from "@/app/api/v1/reports/route"
import { getSafeLocalPath } from "@/lib/storage"
import { can } from "@/lib/permissions"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"

describe("Security & Stabilization Regression Suite", () => {
  const reporterA = {
    id: "user-a",
    name: "Reporter A",
    email: "a@college.edu",
    role: "REPORTER" as const,
    departmentId: null,
    isActive: true,
  }

  const staffA = {
    id: "staff-a",
    name: "Staff A",
    email: "staff@college.edu",
    role: "STAFF" as const,
    departmentId: "dept-elec",
    isActive: true,
  }

  const adminElec = {
    id: "admin-elec",
    name: "Elec Admin",
    email: "admin-elec@college.edu",
    role: "ADMIN" as const,
    departmentId: "dept-elec",
    isActive: true,
  }

  const adminNoDept = {
    id: "admin-nodept",
    name: "Orphan Admin",
    email: "admin-none@college.edu",
    role: "ADMIN" as const,
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("rejects empty or traversal storage keys in getSafeLocalPath", () => {
    expect(() => getSafeLocalPath("")).toThrow()
    expect(() => getSafeLocalPath(".")).toThrow()
    expect(() => getSafeLocalPath("../etc/passwd")).toThrow()
    expect(() => getSafeLocalPath("reports/user-a/../../secret.txt")).toThrow()
  })

  it("rejects unauthenticated upload POST and GET with 401", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue(null as any)

    const postRes = await uploadFilePost(
      new NextRequest("http://localhost:3000/api/v1/uploads/file?key=reports/user-a/test.jpg", {
        method: "POST",
      })
    )
    expect(postRes.status).toBe(401)

    const getRes = await uploadFileGet(
      new NextRequest("http://localhost:3000/api/v1/uploads/file?key=reports/user-a/test.jpg")
    )
    expect(getRes.status).toBe(401)
  })

  it("forbids uploading to another user's storage key (403)", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: reporterA,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const res = await uploadFilePost(
      new NextRequest("http://localhost:3000/api/v1/uploads/file?key=reports/victim-user/test.jpg", {
        method: "POST",
      })
    )
    expect(res.status).toBe(403)
  })

  it("prevents IDOR media attachment using another user's storage key and rejects CLOSED reports", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: reporterA,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.report, "findFirst").mockResolvedValue({
      id: "rep-1",
      status: "IN_PROGRESS",
      reporterId: "user-a",
      assigneeId: "staff-a",
      departmentId: "dept-elec",
    } as any)

    const idorRes = await attachMediaPost(
      new Request("http://localhost:3000/api/v1/reports/rep-1/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "reports/victim-id/secret.jpg",
          kind: "BEFORE",
        }),
      }),
      { params: Promise.resolve({ id: "rep-1" }) }
    )
    expect(idorRes.status).toBe(403)

    vi.spyOn(db.report, "findFirst").mockResolvedValue({
      id: "rep-closed",
      status: "CLOSED",
      reporterId: "user-a",
      assigneeId: "staff-a",
      departmentId: "dept-elec",
    } as any)

    const closedRes = await attachMediaPost(
      new Request("http://localhost:3000/api/v1/reports/rep-closed/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "reports/user-a/photo.jpg",
          kind: "BEFORE",
        }),
      }),
      { params: Promise.resolve({ id: "rep-closed" }) }
    )
    expect(closedRes.status).toBe(400)
  })

  it("enforces ADMIN department scoping in can() for workflow, comment, reopen, and close", () => {
    const sameDeptResource = { reporterId: "r-1", assigneeId: "s-1", departmentId: "dept-elec" }
    const otherDeptResource = { reporterId: "r-1", assigneeId: "s-2", departmentId: "dept-civil" }

    for (const action of [
      "report:status_update",
      "report:upload_after",
      "report:reopen",
      "report:comment",
      "report:close",
    ] as const) {
      expect(can(adminElec, action, sameDeptResource)).toBe(true)
      expect(can(adminElec, action, otherDeptResource)).toBe(false)
      expect(can(adminNoDept, action, sameDeptResource)).toBe(false)
    }
  })

  it("denies ADMIN without departmentId and scopes STAFF to assigneeId in GET /api/v1/reports", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: adminNoDept,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const adminRes = await listReportsGet(new Request("http://localhost:3000/api/v1/reports"))
    expect(adminRes.status).toBe(403)

    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: staffA,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const findManySpy = vi.spyOn(db.report, "findMany").mockResolvedValue([])
    vi.spyOn(db.report, "count").mockResolvedValue(0)

    const staffRes = await listReportsGet(new Request("http://localhost:3000/api/v1/reports"))
    expect(staffRes.status).toBe(200)
    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          assigneeId: "staff-a",
        }),
      })
    )
  })
})
