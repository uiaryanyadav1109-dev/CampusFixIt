import { describe, it, expect } from "vitest"
import { getVisibleNavGroups, getDefaultRouteForRole } from "@/lib/navigation"

describe("Role-Based Navigation Architecture", () => {
  it("hides staff, admin, and super-admin routes from REPORTER", () => {
    const groups = getVisibleNavGroups("REPORTER")
    const hrefs = groups.flatMap((g) => g.items.map((i) => i.href))

    expect(hrefs).toContain("/dashboard")
    expect(hrefs).toContain("/report/new")
    expect(hrefs).toContain("/track")
    expect(hrefs).toContain("/drafts")
    expect(hrefs).toContain("/campus-map")
    expect(hrefs).not.toContain("/staff/tasks")
    expect(hrefs).not.toContain("/admin")
    expect(hrefs).not.toContain("/admin/settings")
    expect(hrefs).not.toContain("/admin/audit")
    expect(hrefs).not.toContain("/admin/health")
  })

  it("shows staff routes to STAFF while hiding admin and super-admin routes", () => {
    const groups = getVisibleNavGroups("STAFF")
    const hrefs = groups.flatMap((g) => g.items.map((i) => i.href))

    expect(hrefs).toContain("/staff/dashboard")
    expect(hrefs).toContain("/staff/tasks")
    expect(hrefs).not.toContain("/admin")
    expect(hrefs).not.toContain("/admin/settings")
  })

  it("shows admin routes to ADMIN while hiding super-admin-only routes", () => {
    const groups = getVisibleNavGroups("ADMIN")
    const hrefs = groups.flatMap((g) => g.items.map((i) => i.href))

    expect(hrefs).toContain("/admin")
    expect(hrefs).toContain("/admin/reports")
    expect(hrefs).toContain("/admin/staff")
    expect(hrefs).toContain("/admin/moderation")
    expect(hrefs).not.toContain("/admin/settings")
    expect(hrefs).not.toContain("/admin/audit")
    expect(hrefs).not.toContain("/admin/health")
  })

  it("exposes all platform control routes to SUPER_ADMIN", () => {
    const groups = getVisibleNavGroups("SUPER_ADMIN")
    const hrefs = groups.flatMap((g) => g.items.map((i) => i.href))

    expect(hrefs).toContain("/admin/settings")
    expect(hrefs).toContain("/admin/audit")
    expect(hrefs).toContain("/admin/health")
  })

  it("returns correct default landing route per role", () => {
    expect(getDefaultRouteForRole("REPORTER")).toBe("/dashboard")
    expect(getDefaultRouteForRole("STAFF")).toBe("/staff/dashboard")
    expect(getDefaultRouteForRole("ADMIN")).toBe("/admin")
    expect(getDefaultRouteForRole("SUPER_ADMIN")).toBe("/admin")
  })
})
