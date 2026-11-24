import { PrismaClient } from '@prisma/client'
import { env } from '@/lib/env'

// Singleton pattern for Next.js hot-reload in development.
// Prevents creating multiple PrismaClient instances.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}
