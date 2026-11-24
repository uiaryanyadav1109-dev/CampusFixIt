import { describe, it, expect } from 'vitest'
import { can, type SessionUser } from '@/lib/permissions'

describe('Role-Based Authorization — can()', () => {
  const reporter: SessionUser = {
    id: 'user-reporter-1',
    name: 'Alice Student',
    email: 'alice@campus.edu',
    role: 'REPORTER',
    departmentId: null,
    isActive: true,
  }

  const staff: SessionUser = {
    id: 'user-staff-1',
    name: 'Bob Maintenance',
    email: 'bob@campus.edu',
    role: 'STAFF',
    departmentId: 'dept-electrical',
    isActive: true,
  }

  const admin: SessionUser = {
    id: 'user-admin-1',
    name: 'Carol Admin',
    email: 'carol@campus.edu',
    role: 'ADMIN',
    departmentId: 'dept-electrical',
    isActive: true,
  }

  const superAdmin: SessionUser = {
    id: 'user-super-1',
    name: 'Dave Super',
    email: 'dave@campus.edu',
    role: 'SUPER_ADMIN',
    departmentId: null,
    isActive: true,
  }

  const inactiveUser: SessionUser = {
    id: 'user-inactive-1',
    name: 'Inactive User',
    email: 'inactive@campus.edu',
    role: 'SUPER_ADMIN',
    departmentId: null,
    isActive: false,
  }

  describe('Inactive User Killswitch', () => {
    it('blocks inactive users from all actions even if they have SUPER_ADMIN role', () => {
      expect(can(inactiveUser, 'report:create')).toBe(false)
      expect(can(inactiveUser, 'master_data:manage')).toBe(false)
      expect(can(inactiveUser, 'report:view_all')).toBe(false)
      expect(can(inactiveUser, 'user:manage')).toBe(false)
    })
  })

  describe('Reporter Permissions', () => {
    it('allows reporter to submit a report', () => {
      expect(can(reporter, 'report:create')).toBe(true)
    })

    it('allows reporter to view own reports', () => {
      expect(can(reporter, 'report:view_own')).toBe(true)
    })

    it('denies reporter from viewing all reports', () => {
      expect(can(reporter, 'report:view_all')).toBe(false)
      expect(can(reporter, 'report:view_all', { reporterId: reporter.id })).toBe(false)
    })

    it('denies reporter from verifying, rejecting, prioritising, or assigning reports', () => {
      expect(can(reporter, 'report:verify')).toBe(false)
      expect(can(reporter, 'report:reject')).toBe(false)
      expect(can(reporter, 'report:prioritise')).toBe(false)
      expect(can(reporter, 'report:assign')).toBe(false)
    })

    it('allows reporter to reopen only their own report', () => {
      expect(can(reporter, 'report:reopen', { reporterId: reporter.id })).toBe(true)
      expect(can(reporter, 'report:reopen', { reporterId: 'other-user' })).toBe(false)
      expect(can(reporter, 'report:reopen')).toBe(false)
    })

    it('allows reporter to comment only on their own report', () => {
      expect(can(reporter, 'report:comment', { reporterId: reporter.id })).toBe(true)
      expect(can(reporter, 'report:comment', { reporterId: 'other-user' })).toBe(false)
      expect(can(reporter, 'report:comment')).toBe(false)
    })

    it('denies reporter from managing master data, analytics, and user lists', () => {
      expect(can(reporter, 'master_data:manage')).toBe(false)
      expect(can(reporter, 'analytics:view')).toBe(false)
      expect(can(reporter, 'user:manage')).toBe(false)
      expect(can(reporter, 'user:view')).toBe(false)
    })
  })

  describe('Maintenance Staff Permissions', () => {
    it('allows staff to view only reports assigned to them', () => {
      expect(can(staff, 'report:view_all', { assigneeId: staff.id })).toBe(true)
      expect(can(staff, 'report:view_all', { assigneeId: 'other-staff' })).toBe(false)
      expect(can(staff, 'report:view_all')).toBe(false)
    })

    it('allows staff to update status and upload after-photos only for assigned tasks', () => {
      expect(can(staff, 'report:status_update', { assigneeId: staff.id })).toBe(true)
      expect(can(staff, 'report:status_update', { assigneeId: 'other-staff' })).toBe(false)
      expect(can(staff, 'report:status_update')).toBe(false)

      expect(can(staff, 'report:upload_after', { assigneeId: staff.id })).toBe(true)
      expect(can(staff, 'report:upload_after', { assigneeId: 'other-staff' })).toBe(false)
      expect(can(staff, 'report:upload_after')).toBe(false)
    })

    it('denies staff from verifying, rejecting, prioritising, assigning, or reopening', () => {
      expect(can(staff, 'report:verify')).toBe(false)
      expect(can(staff, 'report:reject')).toBe(false)
      expect(can(staff, 'report:prioritise')).toBe(false)
      expect(can(staff, 'report:assign')).toBe(false)
      expect(can(staff, 'report:reopen', { assigneeId: staff.id })).toBe(false)
    })

    it('denies staff from master data and user management', () => {
      expect(can(staff, 'master_data:manage')).toBe(false)
      expect(can(staff, 'analytics:view')).toBe(false)
      expect(can(staff, 'user:manage')).toBe(false)
      expect(can(staff, 'user:view')).toBe(false)
    })
  })

  describe('Department Administrator Permissions', () => {
    it('allows admin to view reports only within their own department', () => {
      expect(can(admin, 'report:view_all', { departmentId: 'dept-electrical' })).toBe(true)
      expect(can(admin, 'report:view_all', { departmentId: 'dept-civil' })).toBe(false)
      expect(can(admin, 'report:view_all')).toBe(false)
    })

    it('allows admin to verify, reject, prioritise, and assign reports within their department', () => {
      expect(can(admin, 'report:verify', { departmentId: 'dept-electrical' })).toBe(true)
      expect(can(admin, 'report:verify', { departmentId: 'dept-civil' })).toBe(false)

      expect(can(admin, 'report:reject', { departmentId: 'dept-electrical' })).toBe(true)
      expect(can(admin, 'report:reject', { departmentId: 'dept-civil' })).toBe(false)

      expect(can(admin, 'report:prioritise', { departmentId: 'dept-electrical' })).toBe(true)
      expect(can(admin, 'report:prioritise', { departmentId: 'dept-civil' })).toBe(false)

      expect(can(admin, 'report:assign', { departmentId: 'dept-electrical' })).toBe(true)
      expect(can(admin, 'report:assign', { departmentId: 'dept-civil' })).toBe(false)
    })

    it('allows admin to view analytics and view users for assignment', () => {
      expect(can(admin, 'analytics:view')).toBe(true)
      expect(can(admin, 'user:view')).toBe(true)
    })

    it('denies department admin from managing master data and user roles', () => {
      expect(can(admin, 'master_data:manage')).toBe(false)
      expect(can(admin, 'user:manage')).toBe(false)
    })
  })

  describe('Super Administrator Permissions', () => {
    it('allows super admin to perform all operations across all departments', () => {
      expect(can(superAdmin, 'report:create')).toBe(true)
      expect(can(superAdmin, 'report:view_all')).toBe(true)
      expect(can(superAdmin, 'report:view_all', { departmentId: 'any-dept' })).toBe(true)
      expect(can(superAdmin, 'report:verify')).toBe(true)
      expect(can(superAdmin, 'report:reject')).toBe(true)
      expect(can(superAdmin, 'report:prioritise')).toBe(true)
      expect(can(superAdmin, 'report:assign')).toBe(true)
      expect(can(superAdmin, 'report:status_update')).toBe(true)
      expect(can(superAdmin, 'report:upload_after')).toBe(true)
      expect(can(superAdmin, 'report:reopen')).toBe(true)
      expect(can(superAdmin, 'report:comment')).toBe(true)
      expect(can(superAdmin, 'analytics:view')).toBe(true)
      expect(can(superAdmin, 'user:view')).toBe(true)
      expect(can(superAdmin, 'user:manage')).toBe(true)
      expect(can(superAdmin, 'master_data:manage')).toBe(true)
    })
  })
})
