import { describe, it, expect, vi, beforeEach } from 'vitest'
import { withAuth, Errors } from '@/lib/api'
import * as authModule from '@/lib/auth'
import type { SessionUser } from '@/lib/permissions'

describe('API Security — withAuth()', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns HTTP 401 UNAUTHENTICATED when no active session exists', async () => {
    vi.spyOn(authModule, 'auth').mockResolvedValue(null as any)

    const handler = vi.fn()
    const response = await withAuth(handler)

    expect(response.status).toBe(401)
    const body = await response.json()
    expect(body).toEqual({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Sign in required',
      },
    })
    expect(handler).not.toHaveBeenCalled()
  })

  it('returns HTTP 401 UNAUTHENTICATED when user is inactive', async () => {
    const inactiveUser: SessionUser = {
      id: 'inactive-123',
      name: 'Deactivated User',
      email: 'deactivated@campus.edu',
      role: 'REPORTER',
      departmentId: null,
      isActive: false,
    }

    vi.spyOn(authModule, 'auth').mockResolvedValue({
      user: inactiveUser,
    } as any)

    const handler = vi.fn()
    const response = await withAuth(handler)

    expect(response.status).toBe(401)
    const body = await response.json()
    expect(body.error.code).toBe('UNAUTHENTICATED')
    expect(handler).not.toHaveBeenCalled()
  })

  it('invokes handler with session user when authenticated and active', async () => {
    const activeUser: SessionUser = {
      id: 'active-123',
      name: 'Active Student',
      email: 'student@campus.edu',
      role: 'REPORTER',
      departmentId: null,
      isActive: true,
    }

    vi.spyOn(authModule, 'auth').mockResolvedValue({
      user: activeUser,
    } as any)

    const mockResponse = Response.json({ success: true }, { status: 200 })
    const handler = vi.fn().mockResolvedValue(mockResponse)

    const response = await withAuth(handler)

    expect(handler).toHaveBeenCalledWith(activeUser)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toEqual({ success: true })
  })
})
