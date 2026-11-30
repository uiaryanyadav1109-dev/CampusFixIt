import { describe, it, expect, vi, beforeEach } from "vitest"
import { GET as getMapData } from "@/app/api/v1/map/route"
import { PATCH as patchLocation } from "@/app/api/v1/locations/[id]/route"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"

describe("Interactive Campus Map & Coordinate Verification API", () => {
  const reporterUser = {
    id: "reporter-1",
    name: "Student One",
    email: "student@college.edu",
    role: "REPORTER",
    departmentId: null,
    isActive: true,
  }

  const deptAdminUser = {
    id: "admin-1",
    name: "Electrical Admin",
    email: "admin@college.edu",
    role: "ADMIN",
    departmentId: "dept-elec",
    isActive: true,
  }

  const superAdminUser = {
    id: "super-1",
    name: "Super Admin",
    email: "super@college.edu",
    role: "SUPER_ADMIN",
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns 401 when unauthenticated", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue(null as any)
    const res = await getMapData(new Request("http://localhost:3000/api/v1/map"))
    expect(res.status).toBe(401)
  })

  it("returns privacy-safe map data, building hotspots, and role-scoped detail access for REPORTER", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: reporterUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.location, "findMany").mockResolvedValue([
      {
        id: "loc-1",
        building: "Science Block",
        floor: "Floor 1",
        room: "Lab 101",
        areaType: "BUILDING",
        latitude: 28.6139,
        longitude: 77.209,
        coordinatesVerified: true,
        verifiedAt: new Date(),
      },
      {
        id: "loc-2",
        building: "Library",
        floor: "Ground",
        room: "Reading Hall",
        areaType: null,
        latitude: null,
        longitude: null,
        coordinatesVerified: false,
        verifiedAt: null,
      },
    ] as any)

    vi.spyOn(db.report, "findMany").mockResolvedValue([
      {
        id: "rep-own",
        ticketNo: "CF-2026-0001",
        description: "Broken lab fume hood",
        priority: "CRITICAL",
        status: "IN_PROGRESS",
        reporterId: "reporter-1",
        assigneeId: "staff-1",
        createdAt: new Date(),
        dueAt: null,
        resolvedAt: null,
        category: { id: "cat-1", name: "Lab Equipment" },
        location: {
          id: "loc-1",
          building: "Science Block",
          floor: "Floor 1",
          room: "Lab 101",
          areaType: "BUILDING",
          latitude: 28.6139,
          longitude: 77.209,
          coordinatesVerified: true,
        },
      },
      {
        id: "rep-other",
        ticketNo: "CF-2026-0002",
        description: "Flickering ceiling light",
        priority: "NORMAL",
        status: "RESOLVED",
        reporterId: "reporter-2",
        assigneeId: "staff-1",
        createdAt: new Date(),
        dueAt: null,
        resolvedAt: new Date(),
        category: { id: "cat-2", name: "Electrical" },
        location: {
          id: "loc-1",
          building: "Science Block",
          floor: "Floor 1",
          room: "Lab 101",
          areaType: "BUILDING",
          latitude: 28.6139,
          longitude: 77.209,
          coordinatesVerified: true,
        },
      },
    ] as any)

    vi.spyOn(db.report, "count").mockResolvedValue(2)
    vi.spyOn(db.category, "findMany").mockResolvedValue([
      { id: "cat-1", name: "Lab Equipment" },
    ] as any)

    const res = await getMapData(new Request("http://localhost:3000/api/v1/map"))
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.canManageCoordinates).toBe(false)
    expect(body.summary.verifiedLocations).toBe(1)
    expect(body.summary.unverifiedLocations).toBe(1)
    expect(body.summary.openReports).toBe(1)
    expect(body.summary.criticalReports).toBe(1)
    expect(body.summary.resolvedReports).toBe(1)

    // Privacy check: no reporterId, email, or qrToken exposed
    const own = body.reports.find((r: any) => r.id === "rep-own")
    const other = body.reports.find((r: any) => r.id === "rep-other")
    expect(own.canOpenDetail).toBe(true)
    expect(other.canOpenDetail).toBe(false)
    expect(own.reporterId).toBeUndefined()
    expect(own.reporter).toBeUndefined()
    expect(body.locations[0].qrToken).toBeUndefined()

    // Building aggregation check
    const sci = body.buildings.find((b: any) => b.building === "Science Block")
    expect(sci.centerLatitude).toBe(28.6139)
    expect(sci.criticalCount).toBe(1)
  })

  it("scopes ADMIN report query to user.departmentId", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: deptAdminUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.location, "findMany").mockResolvedValue([])
    const reportFindSpy = vi.spyOn(db.report, "findMany").mockResolvedValue([])
    vi.spyOn(db.report, "count").mockResolvedValue(0)
    vi.spyOn(db.category, "findMany").mockResolvedValue([])

    const res = await getMapData(new Request("http://localhost:3000/api/v1/map?issueType=OPEN"))
    expect(res.status).toBe(200)
    expect(reportFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          departmentId: "dept-elec",
        }),
      })
    )
  })

  it("returns 400 on invalid query parameters", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: reporterUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const res = await getMapData(new Request("http://localhost:3000/api/v1/map?timeRange=invalid"))
    expect(res.status).toBe(400)
  })

  it("denies coordinate verification to non-SUPER_ADMIN users (403)", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: deptAdminUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const res = await patchLocation(
      new Request("http://localhost:3000/api/v1/locations/loc-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: 28.6139,
          longitude: 77.209,
          coordinatesVerified: true,
        }),
      }),
      { params: Promise.resolve({ id: "loc-1" }) }
    )
    expect(res.status).toBe(403)
  })

  it("allows SUPER_ADMIN to save and verify coordinates and records AuditLog", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: superAdminUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.location, "findUnique").mockResolvedValue({
      id: "loc-2",
      building: "Library",
      floor: "Ground",
      room: "Reading Hall",
      latitude: null,
      longitude: null,
      areaType: null,
      coordinatesVerified: false,
    } as any)

    const updateSpy = vi.fn().mockResolvedValue({
      id: "loc-2",
      building: "Library",
      floor: "Ground",
      room: "Reading Hall",
      latitude: 28.6145,
      longitude: 77.2095,
      areaType: "BUILDING",
      coordinatesVerified: true,
    })
    const auditSpy = vi.fn().mockResolvedValue({})

    vi.spyOn(db, "$transaction").mockImplementation(async (cb: any) =>
      cb({
        location: { update: updateSpy },
        auditLog: { create: auditSpy },
      })
    )

    const res = await patchLocation(
      new Request("http://localhost:3000/api/v1/locations/loc-2", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: 28.6145,
          longitude: 77.2095,
          areaType: "BUILDING",
          coordinatesVerified: true,
        }),
      }),
      { params: Promise.resolve({ id: "loc-2" }) }
    )

    expect(res.status).toBe(200)
    expect(updateSpy).toHaveBeenCalled()
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "super-1",
          action: "location.coordinates_verified",
          entity: "Location",
          entityId: "loc-2",
        }),
      })
    )
  })

  it("rejects verifying coordinates when latitude/longitude are missing", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: superAdminUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.location, "findUnique").mockResolvedValue({
      id: "loc-2",
      building: "Library",
      floor: "Ground",
      room: "Reading Hall",
      latitude: null,
      longitude: null,
      coordinatesVerified: false,
    } as any)

    const res = await patchLocation(
      new Request("http://localhost:3000/api/v1/locations/loc-2", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coordinatesVerified: true,
        }),
      }),
      { params: Promise.resolve({ id: "loc-2" }) }
    )

    expect(res.status).toBe(400)
  })
})
