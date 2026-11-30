/**
 * src/lib/community-categories.ts
 * Shared categories for the Community platform discussions.
 */
export const COMMUNITY_CATEGORIES = [
  "All",
  "Electrical Issues",
  "Plumbing and Water",
  "Classroom Problems",
  "Furniture and Equipment",
  "Cleanliness and Sanitation",
  "Internet and Networking",
  "Safety Concerns",
  "Infrastructure",
  "Suggestions",
  "General Campus Discussion",
] as const

export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number]
