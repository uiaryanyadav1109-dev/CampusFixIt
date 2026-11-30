import type { PriorityType } from "@/components/PriorityBadge"

export interface CategoryUxMeta {
  description: string
  subcategories: string[]
  placeholder: string
  impactQuestions: Array<{ id: string; label: string }>
}

export const CATEGORY_UX_META: Record<string, CategoryUxMeta> = {
  Electrical: {
    description: "Fans, lights, switches, sockets, electrical wiring.",
    subcategories: [
      "Fan not working",
      "Fan making unusual noise",
      "Light not working",
      "Switch damaged",
      "Socket damaged",
      "Exposed wiring",
      "Other electrical issue",
    ],
    placeholder: "e.g., The ceiling fan stopped working during class.",
    impactQuestions: [
      { id: "non_functional", label: "Is the equipment completely non-functional?" },
      { id: "exposed_wiring", label: "Is there exposed wiring?" },
      { id: "sparks_heat", label: "Are sparks, burning smells, or unusual heat present?" },
    ],
  },
  Plumbing: {
    description: "Water taps, leaking pipes, drainage, toilets, water supply.",
    subcategories: [
      "Tap leaking",
      "Tap not working",
      "Water supply unavailable",
      "Drain blocked",
      "Toilet not functioning",
      "Water leakage",
      "Other plumbing issue",
    ],
    placeholder: "e.g., Water is continuously leaking from the tap.",
    impactQuestions: [
      { id: "continuous_leak", label: "Is water leaking continuously?" },
      { id: "flooded", label: "Is the floor or surrounding area flooded?" },
      { id: "supply_affected", label: "Is the water supply unavailable?" },
    ],
  },
  Furniture: {
    description: "Broken chairs, desks, cupboards, benches.",
    subcategories: [
      "Chair broken",
      "Desk damaged",
      "Bench damaged",
      "Furniture unstable",
      "Cupboard or locker damaged",
      "Other furniture issue",
    ],
    placeholder: "e.g., The chair leg is broken and unstable.",
    impactQuestions: [
      { id: "unusable", label: "Is the furniture completely unusable?" },
      { id: "unstable_unsafe", label: "Is it unstable or potentially unsafe to sit/use?" },
    ],
  },
  Civil: {
    description: "Walls, ceilings, doors, windows, floors, railings.",
    subcategories: [
      "Door damaged",
      "Window damaged",
      "Wall or plaster crack",
      "Ceiling leak or damage",
      "Floor tile or surface damaged",
      "Other building issue",
    ],
    placeholder: "e.g., Door latch is broken and the door cannot close.",
    impactQuestions: [
      { id: "spreading", label: "Is the damage spreading or worsening?" },
      { id: "falling_risk", label: "Is there a risk of falling material or broken glass?" },
      { id: "access_affected", label: "Is room or corridor access blocked?" },
    ],
  },
  "IT and Network": {
    description: "Wi-Fi, computers, projectors, displays, printers.",
    subcategories: [
      "Projector not working",
      "Wi-Fi unavailable or unstable",
      "Classroom computer issue",
      "Display or smartboard issue",
      "Printer or lab terminal issue",
      "Other IT issue",
    ],
    placeholder: "e.g., The projector powers on but displays no image.",
    impactQuestions: [
      { id: "device_unavailable", label: "Is the device completely unavailable?" },
      { id: "affects_room", label: "Is the issue affecting an entire classroom or network?" },
    ],
  },
  "Lab Equipment": {
    description: "Laboratory benches, instruments, fume hoods, power outlets.",
    subcategories: [
      "Instrument not working",
      "Lab bench or fixture damaged",
      "Gas or water valve issue",
      "Ventilation or fume hood issue",
      "Other lab equipment issue",
    ],
    placeholder: "e.g., Lab workbench power outlet is loose and sparks when plugged in.",
    impactQuestions: [
      { id: "safety_hazard", label: "Does this create a lab safety hazard?" },
      { id: "blocks_lab", label: "Does this prevent scheduled lab work?" },
    ],
  },
  Sanitation: {
    description: "Washroom cleanliness, waste bins, odor, hygiene fixtures.",
    subcategories: [
      "Washroom requires urgent cleaning",
      "Waste bin overflowing or broken",
      "Soap or dispenser damaged",
      "Other sanitation issue",
    ],
    placeholder: "e.g., Washroom sink drainage is backed up and overflowing.",
    impactQuestions: [
      { id: "unusable_facility", label: "Is the washroom or area unusable?" },
      { id: "health_concern", label: "Does it pose an immediate hygiene or slip hazard?" },
    ],
  },
  Other: {
    description: "General campus facility, outdoor pathway, or safety concern.",
    subcategories: [
      "Safety hazard",
      "Outdoor pathway or lighting",
      "Parking or signage issue",
      "Other campus issue",
    ],
    placeholder: "e.g., Broken paving stone near the library entrance.",
    impactQuestions: [
      { id: "safety_risk", label: "Is anyone currently at risk of injury?" },
      { id: "disrupts_use", label: "Is normal campus access disrupted?" },
    ],
  },
}

export const AREA_TYPES = [
  "Classroom",
  "Laboratory",
  "Library",
  "Washroom",
  "Corridor",
  "Staircase",
  "Canteen",
  "Hostel",
  "Office",
  "Parking",
  "Outdoor Pathway",
  "Playground / Open Ground",
  "Common Area",
] as const

export function getCategoryMeta(categoryName?: string | null): CategoryUxMeta {
  if (!categoryName) return CATEGORY_UX_META.Other
  const exact = CATEGORY_UX_META[categoryName]
  if (exact) return exact
  const lower = categoryName.toLowerCase()
  const matchedKey = Object.keys(CATEGORY_UX_META).find((k) => lower.includes(k.toLowerCase()))
  return matchedKey ? CATEGORY_UX_META[matchedKey] : CATEGORY_UX_META.Other
}

export function buildSmartTitle(
  categoryName?: string | null,
  subcategory?: string | null,
  building?: string | null,
  roomOrArea?: string | null
): string {
  const issuePart = subcategory?.trim() || (categoryName ? `${categoryName} issue` : "")
  if (!issuePart) return ""
  const locPart = roomOrArea?.trim() || building?.trim() || ""
  if (!locPart) return issuePart
  return `${issuePart} in ${locPart}`.slice(0, 120)
}

export interface ImpactAnswers {
  atRisk: boolean
  completelyUnusable: boolean
  affectsMultiple: boolean
  gettingWorse: boolean
  categoryFlags: string[]
}

/**
 * Derives a suggested priority from observable impact answers.
 * Ordinary reporters are never allowed to self-assign CRITICAL arbitrarily;
 * severe observable hazards suggest HIGH and trigger a prominent safety notice.
 */
export function deriveSuggestedPriority(impact: ImpactAnswers): {
  suggestedPriority: PriorityType
  showSafetyNotice: boolean
} {
  const hasHazardFlag =
    impact.atRisk ||
    impact.categoryFlags.includes("exposed_wiring") ||
    impact.categoryFlags.includes("sparks_heat") ||
    impact.categoryFlags.includes("falling_risk") ||
    impact.categoryFlags.includes("safety_hazard") ||
    impact.categoryFlags.includes("safety_risk")

  if (hasHazardFlag) {
    return { suggestedPriority: "HIGH", showSafetyNotice: true }
  }
  if (impact.completelyUnusable || impact.affectsMultiple || impact.gettingWorse) {
    return { suggestedPriority: "HIGH", showSafetyNotice: false }
  }
  return { suggestedPriority: "NORMAL", showSafetyNotice: false }
}
