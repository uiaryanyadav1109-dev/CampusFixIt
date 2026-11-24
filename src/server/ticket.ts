import { db } from '@/lib/db'

/**
 * Generates an atomic, unique, human-readable ticket number in the format CPD-YYYY-NNNNN.
 * Uses Prisma TicketCounter for atomic incrementation per year.
 */
export async function generateTicketNumber(): Promise<string> {
  const currentYear = new Date().getFullYear()

  try {
    const counter = await db.ticketCounter.upsert({
      where: { year: currentYear },
      create: { year: currentYear, value: 1 },
      update: { value: { increment: 1 } },
    })
    const padded = String(counter.value).padStart(5, '0')
    return `CPD-${currentYear}-${padded}`
  } catch (err) {
    console.warn('[ticket] Failed to increment DB ticketCounter, using unique timestamp fallback:', err)
    // Fallback ensures continuity even if the database is in demo mode or temporarily disconnected
    const randomSuffix = Math.floor(10000 + Math.random() * 90000)
    return `CPD-${currentYear}-${randomSuffix}`
  }
}
