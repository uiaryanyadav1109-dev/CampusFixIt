import { db } from "@/lib/db"
import { can, type SessionUser } from "@/lib/permissions"

export const DUPLICATE_CONFIG = {
  RESOLVED_WINDOW_DAYS: 7,
  MAX_CANDIDATES: 50,
  MAX_RESULTS: 5,
  LIKELY_THRESHOLD: 0.7,
  POSSIBLE_THRESHOLD: 0.4,
  SIMILAR_THRESHOLD: 0.25,
} as const

export type DuplicateStrength =
  | "LIKELY_DUPLICATE"
  | "POSSIBLE_DUPLICATE"
  | "SIMILAR_DIFFERENT"

export interface DuplicateCheckInput {
  categoryId?: string | null
  categoryName?: string | null
  building?: string | null
  floor?: string | null
  room?: string | null
  title?: string | null
  description?: string | null
}

export interface DuplicateMatch {
  id: string
  ticketNo: string
  title: string
  categoryName: string
  building: string
  floor: string
  room: string
  status: string
  createdAt: string
  strength: DuplicateStrength
  strengthLabel: string
  score: number
  matchReasons: string[]
  thumbnailUrl: string | null
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "has", "not",
  "are", "was", "were", "been", "near", "room", "floor", "block", "building",
  "issue", "broken", "damaged", "please", "fix", "campus", "there", "here",
])

export function tokenizeText(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  return new Set(tokens)
}

export function computeTokenSimilarity(a: Set<string>, b: Set<string>): {
  score: number
  shared: string[]
} {
  if (a.size === 0 || b.size === 0) return { score: 0, shared: [] }
  const shared: string[] = []
  for (const token of a) {
    if (b.has(token)) shared.push(token)
  }
  const unionSize = a.size + b.size - shared.length
  return {
    score: unionSize > 0 ? shared.length / unionSize : 0,
    shared,
  }
}

function classifyScore(score: number): { strength: DuplicateStrength; label: string } | null {
  if (score >= DUPLICATE_CONFIG.LIKELY_THRESHOLD) {
    return { strength: "LIKELY_DUPLICATE", label: "Likely duplicate" }
  }
  if (score >= DUPLICATE_CONFIG.POSSIBLE_THRESHOLD) {
    return { strength: "POSSIBLE_DUPLICATE", label: "Possible duplicate" }
  }
  if (score >= DUPLICATE_CONFIG.SIMILAR_THRESHOLD) {
    return { strength: "SIMILAR_DIFFERENT", label: "Similar issue, probably different" }
  }
  return null
}

/**
 * Finds potential duplicate active reports using indexed location/category/status queries
 * and explainable keyword/location matching. Never exposes private reporter details.
 */
export async function findDuplicateCandidates(
  input: DuplicateCheckInput,
  user: SessionUser
): Promise<DuplicateMatch[]> {
  const building = input.building?.trim() || ""
  const floor = input.floor?.trim() || ""
  const room = input.room?.trim() || ""
  const categoryId = input.categoryId?.trim() || ""
  const categoryName = input.categoryName?.trim() || ""
  const queryText = [input.title || "", input.description || ""].join(" ").trim()

  if (!building && !categoryId && !categoryName && queryText.length < 5) {
    return []
  }

  const resolvedCutoff = new Date(
    Date.now() - DUPLICATE_CONFIG.RESOLVED_WINDOW_DAYS * 24 * 60 * 60 * 1000
  )

  const candidates = await db.report.findMany({
    where: {
      OR: [
        { status: { in: ["SUBMITTED", "VERIFIED", "ASSIGNED", "IN_PROGRESS"] } },
        { status: "RESOLVED", resolvedAt: { gte: resolvedCutoff } },
      ],
      ...(building
        ? { location: { building: { equals: building, mode: "insensitive" } } }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: DUPLICATE_CONFIG.MAX_CANDIDATES,
    select: {
      id: true,
      ticketNo: true,
      reporterId: true,
      assigneeId: true,
      departmentId: true,
      description: true,
      status: true,
      createdAt: true,
      category: { select: { id: true, name: true } },
      location: { select: { building: true, floor: true, room: true } },
      media: {
        where: { kind: "BEFORE" },
        take: 1,
        select: { key: true },
      },
    },
  })

  const inputTokens = tokenizeText(queryText)
  const matches: DuplicateMatch[] = []

  for (const rep of candidates) {
    let score = 0
    const reasons: string[] = []

    const sameBuilding =
      building && rep.location.building.toLowerCase() === building.toLowerCase()
    const sameFloor = floor && rep.location.floor.toLowerCase() === floor.toLowerCase()
    const sameRoom = room && rep.location.room.toLowerCase() === room.toLowerCase()

    if (sameBuilding && sameFloor && sameRoom) {
      score += 0.35
      reasons.push("Exact same building, floor & room")
    } else if (sameBuilding && sameRoom) {
      score += 0.3
      reasons.push("Same building & room")
    } else if (sameBuilding) {
      score += 0.15
      reasons.push("Same building")
    }

    const sameCategory =
      (categoryId && rep.category.id === categoryId) ||
      (categoryName && rep.category.name.toLowerCase() === categoryName.toLowerCase())

    if (sameCategory) {
      score += 0.25
      reasons.push(`Same category (${rep.category.name})`)
    }

    const repTokens = tokenizeText(rep.description)
    const { score: textSim, shared } = computeTokenSimilarity(inputTokens, repTokens)
    if (textSim > 0) {
      score += Math.min(0.4, textSim * 0.65)
      if (shared.length > 0) {
        reasons.push(`Matching keywords: ${shared.slice(0, 4).join(", ")}`)
      }
    }

    const classification = classifyScore(score)
    if (!classification) continue

    const canViewMedia =
      rep.reporterId === user.id ||
      can(user, "report:view_all", {
        reporterId: rep.reporterId,
        assigneeId: rep.assigneeId,
        departmentId: rep.departmentId,
      })

    const firstLine = rep.description.split("\n")[0]?.trim() || rep.category.name
    const titleSummary = firstLine.length > 90 ? `${firstLine.slice(0, 87)}...` : firstLine

    matches.push({
      id: rep.id,
      ticketNo: rep.ticketNo,
      title: titleSummary,
      categoryName: rep.category.name,
      building: rep.location.building,
      floor: rep.location.floor,
      room: rep.location.room,
      status: rep.status,
      createdAt: rep.createdAt.toISOString(),
      strength: classification.strength,
      strengthLabel: classification.label,
      score: Number(score.toFixed(2)),
      matchReasons: reasons,
      thumbnailUrl:
        canViewMedia && rep.media[0]?.key
          ? `/api/v1/uploads/file?key=${encodeURIComponent(rep.media[0].key)}`
          : null,
    })
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, DUPLICATE_CONFIG.MAX_RESULTS)
}
