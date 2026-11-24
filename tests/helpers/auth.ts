/**
 * tests/helpers/auth.ts
 *
 * Mock session and user fixtures for unit & API integration testing.
 */

import type { SessionUser, Role } from '@/lib/permissions'
import * as authModule from '@/lib/auth'
import { vi } from 'vitest'

export function createMockUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    id: 'user-' + Math.random().toString(36).substring(7),
    name: 'Test User',
    email: 'test@campus.edu',
    role: 'REPORTER',
    departmentId: null,
    isActive: true,
    ...overrides,
  }
}

export function mockReporter(overrides: Partial<SessionUser> = {}): SessionUser {
  return createMockUser({ role: 'REPORTER', ...overrides })
}

export function mockStaff(overrides: Partial<SessionUser> = {}): SessionUser {
  return createMockUser({ role: 'STAFF', departmentId: 'dept-electrical', ...overrides })
}

export function mockAdmin(overrides: Partial<SessionUser> = {}): SessionUser {
  return createMockUser({ role: 'ADMIN', departmentId: 'dept-electrical', ...overrides })
}

export function mockSuperAdmin(overrides: Partial<SessionUser> = {}): SessionUser {
  return createMockUser({ role: 'SUPER_ADMIN', ...overrides })
}

export function mockAuthSession(user: SessionUser | null) {
  vi.spyOn(authModule, 'auth').mockResolvedValue(user ? { user } : null as any)
  vi.spyOn(authModule, 'getSessionUser').mockResolvedValue(user)
}
