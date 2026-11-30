import { describe, it, expect, vi, beforeEach } from "vitest"
import { POST as checkDuplicates } from "@/app/api/v1/reports/duplicates/route"
import { findDuplicateCandidates, tokenizeText, computeTokenSimilarity } from "@/server/duplicate-detection"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"
import { resetRateLimits } from "@/lib/rate-limit"

describe("Feature 3 — Duplicate Issue Detection", () => {
  const reporterUser = {
    id: "user-reporter-1",
    name: "Reporter",
    email: "reporter@college.edu",
    role: "REPORTER" as const,
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    resetRateLimits()
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: reporterUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)
  })

  it("tokenizes text and computes explainable keyword similarity", () => {
    const a = tokenizeText("Leaking water tap in washroom sink")
    const b = tokenizeText("Water tap leaking continuously in washroom")
    const sim = computeTokenSimilarity(a, b)
    expect(sim.score).toBeGreaterThan(0.4)
    expect(sim.shared).toContain("leaking")
    expect(sim.shared).toContain("water")
    expect(sim.shared).toContain("tap")
  })

  it("identifies exact location + category + keyword match as LIKELY_DUPLICATE and hides private media from other reporters", async () => {
    vi.spyOn(db.report, "findMany").mockResolvedValue([
      {
        id: "rep-existing-1",
        ticketNo: "CPD-2026-00010",
        reporterId: "other-student-99",
        assigneeId: null,
        departmentId: "dept-1",
        description: "Leaking water tap in washroom sink",
        status: "SUBMITTED",
        createdAt: new Date(),
        category: { id: "cat-plumbing", name: "Plumbing" },
        location: { building: "Academic Block A", floor: "Ground Floor", room: "A-101" },
        media: [{ key: "reports/other-student-99/secret.jpg" }],
      },
      {
        id: "rep-different-2",
        ticketNo: "CPD-2026-00011",
        reporterId: "other-student-99",
        assigneeId: null,
        departmentId: "dept-2",
        description: "Projector bulb flickering during lecture",
        status: "ASSIGNED",
        createdAt: new Date(),
        category: { id: "cat-elec", name: "Electrical" },
        location: { building: "Academic Block A", floor: "First Floor", room: "A-201" },
        media: [],
      },
    ] as any)

    const matches = await findDuplicateCandidates(
      {
        categoryId: "cat-plumbing",
        categoryName: "Plumbing",
        building: "Academic Block A",
        floor: "Ground Floor",
        room: "A-101",
        description: "Water tap leaking in washroom sink",
      },
      reporterUser
    )

    expect(matches).toHaveLength(1)
    expect(matches[0].ticketNo).toBe("CPD-2026-00010")
    expect(matches[0].strength).toBe("LIKELY_DUPLICATE")
    // Must not leak private image URL to another reporter
    expect(matches[0].thumbnailUrl).toBeNull()
  })

  it("enforces rate limiting on POST /api/v1/reports/duplicates", async () => {
    vi.spyOn(db.report, "findMany").mockResolvedValue([] as any)

    let lastStatus = 200
    for (let i = 0; i < 62; i++) {
      const req = new Request("http://localhost:3000/api/v1/reports/duplicates", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.88" },
        body: JSON.stringify({ building: "Academic Block A" }),
      })
      const res = await checkDuplicates(req as any)
      lastStatus = res.status
    }
    expect(lastStatus).toBe(429)
  })
})
