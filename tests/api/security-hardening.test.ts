import { describe, it, expect, vi, beforeEach } from "vitest"
import { NextRequest } from "next/server"
import { renderEmail } from "@/lib/email/templates"
import { sanitizeCallbackUrl } from "@/lib/safe-redirect"
import { GET as getReportDetail } from "@/app/api/v1/reports/[id]/route"
import { GET as searchGet } from "@/app/api/v1/search/route"
import { POST as uploadSignPost } from "@/app/api/v1/uploads/sign/route"
import { POST as autoClosePost } from "@/app/api/cron/auto-close/route"
import { db } from "@/lib/db"
import * as authModule from "@/lib/auth"

describe("Security Hardening & Vulnerability Remediation Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("escapes HTML/XSS payloads and blocks javascript: URLs in email templates", () => {
    const rendered = renderEmail("REPORT_VERIFIED", {
      ticketNo: "CF-2026-0001",
      title: '<img src=x onerror="alert(1)">',
      status: "VERIFIED",
      recipientName: "<b>Student</b>",
      actorName: '<script>alert("xss")</script>',
      note: 'Check <a href="http://evil.com">here</a>',
      reportUrl: "javascript:alert(1)",
      timestamp: "2026-11-30",
    })

    expect(rendered.html).not.toContain("<script>")
    expect(rendered.html).not.toContain("<img src=x")
    expect(rendered.html).not.toContain("javascript:alert(1)")
    expect(rendered.html).toContain("&lt;script&gt;")
    expect(rendered.html).toContain('href="#"')
  })

  it("blocks control-character, backslash, and protocol-relative open redirects", () => {
    expect(sanitizeCallbackUrl("/\t/evil.com")).toBe("/dashboard")
    expect(sanitizeCallbackUrl("/\n/evil.com")).toBe("/dashboard")
    expect(sanitizeCallbackUrl("/\\evil.com")).toBe("/dashboard")
    expect(sanitizeCallbackUrl("//evil.com")).toBe("/dashboard")
    expect(sanitizeCallbackUrl("https://evil.com/phish")).toBe("/dashboard")
    expect(sanitizeCallbackUrl("/reports/rep-1?tab=history")).toBe("/reports/rep-1?tab=history")
  })

  it("redacts anonymous reporter PII for ADMIN/STAFF while preserving it for owner", async () => {
    const mockReport = {
      id: "rep-anon",
      ticketNo: "CF-2026-0099",
      reporterId: "student-99",
      assigneeId: "staff-1",
      departmentId: "dept-1",
      isAnonymous: true,
      description: "Leaking pipe",
      priority: "NORMAL",
      status: "ASSIGNED",
      category: { id: "cat-1", name: "Plumbing" },
      location: { id: "loc-1", building: "Block A", floor: "1", room: "101" },
      department: { id: "dept-1", name: "Plumbing" },
      reporter: { id: "student-99", name: "Real Student", email: "real@college.edu", campusId: "S99" },
      assignee: { id: "staff-1", name: "Staff One", email: "staff@college.edu", role: "STAFF" },
      media: [],
      history: [],
      assignments: [],
      comments: [
        {
          id: "c1",
          userId: "student-99",
          body: "Follow-up",
          isInternal: false,
          user: { id: "student-99", name: "Real Student", role: "REPORTER" },
        },
      ],
    }

    vi.spyOn(db.report, "findFirst").mockResolvedValue(mockReport as any)

    // Staff caller sees redacted reporter
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: {
        id: "staff-1",
        name: "Staff One",
        email: "staff@college.edu",
        role: "STAFF",
        departmentId: "dept-1",
        isActive: true,
      },
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const staffRes = await getReportDetail(
      new Request("http://localhost:3000/api/v1/reports/rep-anon"),
      { params: Promise.resolve({ id: "rep-anon" }) }
    )
    expect(staffRes.status).toBe(200)
    const staffBody = await staffRes.json()
    expect(staffBody.reporter.name).toBe("Anonymous Reporter")
    expect(staffBody.reporter.email).toBeNull()
    expect(staffBody.comments[0].user.name).toBe("Anonymous Reporter")

    // Owner sees their own details
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: {
        id: "student-99",
        name: "Real Student",
        email: "real@college.edu",
        role: "REPORTER",
        departmentId: null,
        isActive: true,
      },
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    const ownerRes = await getReportDetail(
      new Request("http://localhost:3000/api/v1/reports/rep-anon"),
      { params: Promise.resolve({ id: "rep-anon" }) }
    )
    expect(ownerRes.status).toBe(200)
    const ownerBody = await ownerRes.json()
    expect(ownerBody.reporter.email).toBe("real@college.edu")
  })

  it("prevents unassigned ADMIN from enumerating campus users via /api/v1/search", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: {
        id: "admin-nodept-search",
        name: "Orphan Admin",
        email: "orphan@college.edu",
        role: "ADMIN",
        departmentId: null,
        isActive: true,
      },
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    vi.spyOn(db.report, "findMany").mockResolvedValue([])
    vi.spyOn(db.communityPost, "findMany").mockResolvedValue([])
    vi.spyOn(db.location, "findMany").mockResolvedValue([])
    vi.spyOn(db.category, "findMany").mockResolvedValue([])
    const userFindSpy = vi.spyOn(db.user, "findMany").mockResolvedValue([])

    const res = await searchGet(new NextRequest("http://localhost:3000/api/v1/search?q=admin"))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.users).toEqual([])
    expect(userFindSpy).not.toHaveBeenCalled()
  })

  it("rejects CRON_SECRET passed via URL query parameter", async () => {
    const prev = process.env.CRON_SECRET
    process.env.CRON_SECRET = "test-cron-secret-value"
    try {
      const res = await autoClosePost(
        new Request("http://localhost:3000/api/cron/auto-close?secret=test-cron-secret-value", {
          method: "POST",
        })
      )
      expect(res.status).toBe(401)
    } finally {
      process.env.CRON_SECRET = prev
    }
  })

  it("enforces rate limiting on /api/v1/uploads/sign after 30 requests", async () => {
    vi.spyOn(authModule, "auth").mockResolvedValue({
      user: {
        id: "rate-limit-uploader",
        name: "Uploader",
        email: "u@college.edu",
        role: "REPORTER",
        departmentId: null,
        isActive: true,
      },
      expires: new Date(Date.now() + 3600_000).toISOString(),
    } as any)

    let lastStatus = 201
    for (let i = 0; i < 31; i++) {
      const res = await uploadSignPost(
        new Request("http://localhost:3000/api/v1/uploads/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: "photo.jpg",
            mimeType: "image/jpeg",
            sizeBytes: 1024,
          }),
        })
      )
      lastStatus = res.status
    }
    expect(lastStatus).toBe(429)
  })
})
