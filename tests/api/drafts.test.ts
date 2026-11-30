import { describe, it, expect, vi, beforeEach } from "vitest"
import { GET as listDrafts, POST as createDraft } from "@/app/api/v1/drafts/route"
import { GET as getDraft, PATCH as updateDraft, DELETE as deleteDraft } from "@/app/api/v1/drafts/[id]/route"
import { POST as submitDraft } from "@/app/api/v1/drafts/[id]/submit/route"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"
import { resetRateLimits } from "@/lib/rate-limit"
import * as ticketModule from "@/server/ticket"

describe("Feature 1 — Report Drafts & Autosave API", () => {
  const ownerUser = {
    id: "user-owner-1",
    name: "Owner Student",
    email: "owner@college.edu",
    role: "REPORTER",
    departmentId: null,
    isActive: true,
  }

  const otherUser = {
    id: "user-other-2",
    name: "Other Student",
    email: "other@college.edu",
    role: "REPORTER",
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    resetRateLimits()
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: ownerUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)
  })

  it("lists only active drafts for the authenticated owner", async () => {
    const findManySpy = vi.spyOn(db.reportDraft, "findMany").mockResolvedValue([
      {
        id: "draft-1",
        userId: ownerUser.id,
        title: "Broken fan",
        description: "Ceiling fan wobbling",
        categoryId: "cat-1",
        categoryName: "Electrical",
        building: "Academic Block A",
        floor: "Ground Floor",
        room: "A-101",
        currentStep: 3,
        status: "ACTIVE",
        version: 2,
        lastAutosavedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        attachments: [
          {
            id: "att-1",
            key: `reports/${ownerUser.id}/fan.jpg`,
            filename: "fan.jpg",
            mimeType: "image/jpeg",
            sizeBytes: 12000,
          },
        ],
      },
    ] as any)

    const res = await listDrafts()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.items).toHaveLength(1)
    expect(body.items[0].progress).toBe(100)
    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: ownerUser.id, status: "ACTIVE" },
      })
    )
  })

  it("creates a draft with valid storage attachment owned by the user", async () => {
    vi.spyOn(db.reportDraft, "create").mockResolvedValue({
      id: "draft-new",
      userId: ownerUser.id,
      title: null,
      description: "Leaking tap",
      categoryId: "cat-plumbing",
      categoryName: "Plumbing",
      building: "Academic Block A",
      floor: "Ground Floor",
      room: "A-101",
      currentStep: 3,
      status: "ACTIVE",
      version: 1,
      lastAutosavedAt: new Date(),
      attachments: [
        {
          id: "att-1",
          key: `reports/${ownerUser.id}/tap.jpg`,
          filename: "tap.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 5000,
        },
      ],
    } as any)

    const req = new Request("http://localhost:3000/api/v1/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: "cat-plumbing",
        categoryName: "Plumbing",
        building: "Academic Block A",
        floor: "Ground Floor",
        room: "A-101",
        description: "Leaking tap",
        currentStep: 3,
        attachments: [
          {
            key: `reports/${ownerUser.id}/tap.jpg`,
            filename: "tap.jpg",
            mimeType: "image/jpeg",
            sizeBytes: 5000,
          },
        ],
      }),
    })

    const res = await createDraft(req as any)
    expect(res.status).toBe(201)
  })

  it("blocks unauthorized user from reading, updating, deleting, or submitting another user's draft", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: otherUser,
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.reportDraft, "findUnique").mockResolvedValue({
      id: "draft-1",
      userId: ownerUser.id,
      status: "ACTIVE",
      version: 1,
      attachments: [],
    } as any)

    const ctx = { params: Promise.resolve({ id: "draft-1" }) }

    expect((await getDraft(new Request("http://localhost/api/v1/drafts/draft-1") as any, ctx)).status).toBe(403)
    expect(
      (
        await updateDraft(
          new Request("http://localhost/api/v1/drafts/draft-1", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ description: "Tamper" }),
          }) as any,
          ctx
        )
      ).status
    ).toBe(403)
    expect((await deleteDraft(new Request("http://localhost/api/v1/drafts/draft-1") as any, ctx)).status).toBe(403)
    expect((await submitDraft(new Request("http://localhost/api/v1/drafts/draft-1/submit") as any, ctx)).status).toBe(403)
  })

  it("rejects stale autosave updates with 409 VERSION_CONFLICT", async () => {
    vi.spyOn(db.reportDraft, "findUnique").mockResolvedValue({
      id: "draft-1",
      userId: ownerUser.id,
      status: "ACTIVE",
      version: 3,
    } as any)

    const res = await updateDraft(
      new Request("http://localhost/api/v1/drafts/draft-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Older tab state", expectedVersion: 2 }),
      }) as any,
      { params: Promise.resolve({ id: "draft-1" }) }
    )

    expect(res.status).toBe(409)
  })

  it("prevents duplicate submission of an already submitted draft", async () => {
    vi.spyOn(db.reportDraft, "findUnique").mockResolvedValue({
      id: "draft-1",
      userId: ownerUser.id,
      status: "SUBMITTED",
      submittedReportId: "rep-123",
      attachments: [],
    } as any)

    const res = await submitDraft(
      new Request("http://localhost/api/v1/drafts/draft-1/submit", { method: "POST" }) as any,
      { params: Promise.resolve({ id: "draft-1" }) }
    )
    expect(res.status).toBe(409)
  })

  it("preserves draft if validation fails during submission", async () => {
    vi.spyOn(db.reportDraft, "findUnique").mockResolvedValue({
      id: "draft-1",
      userId: ownerUser.id,
      status: "ACTIVE",
      categoryName: "Plumbing",
      building: "Academic Block A",
      floor: "Ground Floor",
      room: "A-101",
      description: "Short", // < 10 chars
      attachments: [],
    } as any)

    const res = await submitDraft(
      new Request("http://localhost/api/v1/drafts/draft-1/submit", { method: "POST" }) as any,
      { params: Promise.resolve({ id: "draft-1" }) }
    )
    expect(res.status).toBe(400)
  })

  it("converts active draft to official Report with ticketNo and transfers attachments", async () => {
    vi.spyOn(ticketModule, "generateTicketNumber").mockResolvedValue("CPD-2026-00099")
    vi.spyOn(db.userSettings, "findUnique").mockResolvedValue(null)
    vi.spyOn(db.notification, "upsert").mockResolvedValue({} as any)
    vi.spyOn(db.reportDraft, "findUnique").mockResolvedValue({
      id: "draft-1",
      userId: ownerUser.id,
      status: "ACTIVE",
      title: "Leaking tap",
      categoryId: "cat-1",
      categoryName: "Plumbing",
      building: "Academic Block A",
      floor: "Ground Floor",
      room: "A-101",
      description: "Water leaking continuously from sink tap",
      priority: "HIGH",
      duplicateWarningReviewed: true,
      attachments: [
        {
          id: "att-1",
          key: `reports/${ownerUser.id}/tap.jpg`,
          filename: "tap.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 5000,
        },
      ],
    } as any)

    const createMediaSpy = vi.fn().mockResolvedValue({ count: 1 })
    const updateDraftSpy = vi.fn().mockResolvedValue({})

    vi.spyOn(db, "$transaction").mockImplementation(async (fn: any) =>
      fn({
        reportDraft: {
          findUnique: vi.fn().mockResolvedValue({ status: "ACTIVE", submittedReportId: null }),
          update: updateDraftSpy,
        },
        category: {
          findFirst: vi.fn().mockResolvedValue({
            id: "cat-1",
            name: "Plumbing",
            defaultDepartmentId: "dept-1",
            defaultPriority: "HIGH",
          }),
        },
        location: {
          findFirst: vi.fn().mockResolvedValue({
            id: "loc-1",
            building: "Academic Block A",
            floor: "Ground Floor",
            room: "A-101",
          }),
        },
        report: {
          create: vi.fn().mockResolvedValue({
            id: "rep-99",
            ticketNo: "CPD-2026-00099",
            status: "SUBMITTED",
            priority: "HIGH",
            category: { name: "Plumbing" },
            location: { building: "Academic Block A", floor: "Ground Floor", room: "A-101" },
            department: { name: "Civil" },
          }),
        },
        statusHistory: { create: vi.fn().mockResolvedValue({}) },
        reportMedia: { createMany: createMediaSpy },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    )

    const res = await submitDraft(
      new Request("http://localhost/api/v1/drafts/draft-1/submit", { method: "POST" }) as any,
      { params: Promise.resolve({ id: "draft-1" }) }
    )
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.ticketNo).toBe("CPD-2026-00099")
    expect(createMediaSpy).toHaveBeenCalled()
    expect(updateDraftSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "SUBMITTED", submittedReportId: "rep-99" }),
      })
    )
  })
})
