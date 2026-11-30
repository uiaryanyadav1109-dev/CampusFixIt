/**
 * tests/helpers/setup.ts
 * Global test setup. External services (storage, email, SSO) are mocked here.
 */
import { vi } from 'vitest'

// Set test environment variables so env.ts validation passes cleanly
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/campusfixit_test'
process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'dev-secret-for-testing-purposes-123'
process.env.ALLOWED_EMAIL_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'college.edu'
Object.assign(process.env, { NODE_ENV: 'test' })

// Mock next-auth — prevents real OAuth calls in unit/api tests
vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
  default: vi.fn(() => ({
    handlers: { GET: vi.fn(), POST: vi.fn() },
    auth: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  })),
}))

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>()
  return {
    ...actual,
    auth: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    handlers: { GET: vi.fn(), POST: vi.fn() },
    getSessionUser: vi.fn(),
  }
})

// Mock Resend email client preserving helpers
vi.mock('@/lib/email', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/email')>()
  return {
    ...actual,
    sendEmail: vi.fn().mockResolvedValue({ id: 'mock-email-id' }),
  }
})

// Mock storage client preserving utility functions
vi.mock('@/lib/storage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/storage')>()
  return {
    ...actual,
    getSignedUploadUrl: vi.fn().mockResolvedValue('https://mock-storage.example.com/upload'),
    getSignedDownloadUrl: vi.fn().mockResolvedValue('https://mock-storage.example.com/file'),
    objectExists: vi.fn().mockResolvedValue(true),
  }
})
