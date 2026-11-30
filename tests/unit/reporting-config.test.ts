import { describe, it, expect } from "vitest"
import {
  buildSmartTitle,
  deriveSuggestedPriority,
  getCategoryMeta,
} from "@/lib/reporting-config"

describe("Reporting Experience Configuration", () => {
  it("returns category-specific subcategories, placeholders, and impact questions", () => {
    const elec = getCategoryMeta("Electrical")
    expect(elec.subcategories).toContain("Fan not working")
    expect(elec.impactQuestions.some((q) => q.id === "exposed_wiring")).toBe(true)

    const plumbing = getCategoryMeta("Plumbing")
    expect(plumbing.subcategories).toContain("Tap leaking")
    expect(plumbing.impactQuestions.some((q) => q.id === "flooded")).toBe(true)
  })

  it("generates intelligent non-generic issue titles", () => {
    expect(buildSmartTitle("Electrical", "Fan not working", "Academic Block A", "A-101")).toBe(
      "Fan not working in A-101"
    )
    expect(buildSmartTitle("Plumbing", null, "Hostel Block 1", null)).toBe(
      "Plumbing issue in Hostel Block 1"
    )
    expect(buildSmartTitle(null, null, null, null)).toBe("")
  })

  it("derives HIGH priority and safety notice for observable hazards without letting reporters self-assign CRITICAL", () => {
    const safeNormal = deriveSuggestedPriority({
      atRisk: false,
      completelyUnusable: false,
      affectsMultiple: false,
      gettingWorse: false,
      categoryFlags: [],
    })
    expect(safeNormal.suggestedPriority).toBe("NORMAL")
    expect(safeNormal.showSafetyNotice).toBe(false)

    const hazard = deriveSuggestedPriority({
      atRisk: true,
      completelyUnusable: true,
      affectsMultiple: true,
      gettingWorse: false,
      categoryFlags: ["exposed_wiring"],
    })
    expect(hazard.suggestedPriority).toBe("HIGH")
    expect(hazard.showSafetyNotice).toBe(true)
  })
})
