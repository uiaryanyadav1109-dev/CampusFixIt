import { describe, it, expect } from 'vitest'
import { can, type SessionUser } from '@/lib/permissions'

describe('Comprehensive RBAC Matrix & Scope Auditing', () => {
  // 1. Roles Definition
  const studentUser: SessionUser = {
    id: 'usr-student-1',
    name: 'Aryan Yadav (Student)',
    email: 'student@college.edu',
    role: 'REPORTER',
    departmentId: null,
    isActive: true,
  }

  const staffUser: SessionUser = {
    id: 'usr-staff-1',
    name: 'Ramesh Kumar (Maintenance)',
    email: 'ramesh.staff@college.edu',
    role: 'STAFF',
    departmentId: 'dept-civil',
    isActive: true,
  }

  const deptAdminCivil: SessionUser = {
    id: 'usr-admin-civil',
    name: 'Priya Sharma (Civil Admin)',
    email: 'priya.admin@college.edu',
    role: 'ADMIN',
    departmentId: 'dept-civil',
    isActive: true,
  }

  const deptAdminElectrical: SessionUser = {
    id: 'usr-admin-elec',
    name: 'Manoj Singh (Electrical Admin)',
    email: 'manoj.admin@college.edu',
    role: 'ADMIN',
    departmentId: 'dept-elec',
    isActive: true,
  }

  const superAdmin: SessionUser = {
    id: 'usr-super-1',
    name: 'Dr. Swaminathan (Super Admin)',
    email: 'superadmin@college.edu',
    role: 'SUPER_ADMIN',
    departmentId: null,
    isActive: true,
  }

  const inactiveAdmin: SessionUser = {
    id: 'usr-inactive-admin',
    name: 'Suspended Admin',
    email: 'suspended@college.edu',
    role: 'ADMIN',
    departmentId: 'dept-civil',
    isActive: false,
  }

  // Sample Resources
  const ownReport = {
    reporterId: 'usr-student-1',
    assigneeId: 'usr-staff-1',
    departmentId: 'dept-civil',
  }

  const otherReport = {
    reporterId: 'usr-other-student',
    assigneeId: 'usr-other-staff',
    departmentId: 'dept-civil',
  }

  const otherDeptReport = {
    reporterId: 'usr-other-student',
    assigneeId: 'usr-other-staff',
    departmentId: 'dept-elec',
  }

  describe('A. Student / Reporter Permissions & Restrictions', () => {
    it('allows student to submit and view own reports', () => {
      expect(can(studentUser, 'report:create')).toBe(true)
      expect(can(studentUser, 'reports.create')).toBe(true)
      expect(can(studentUser, 'report:view_own', ownReport)).toBe(true)
      expect(can(studentUser, 'reports.view.own', ownReport)).toBe(true)
    })

    it('allows student to comment on their own report', () => {
      expect(can(studentUser, 'report:comment', ownReport)).toBe(true)
    })

    it('blocks student from commenting on another user private report', () => {
      expect(can(studentUser, 'report:comment', otherReport)).toBe(false)
    })

    it('allows student to reopen their own report', () => {
      expect(can(studentUser, 'report:reopen', ownReport)).toBe(true)
    })

    it('blocks student from administrative and triage actions', () => {
      expect(can(studentUser, 'report:verify')).toBe(false)
      expect(can(studentUser, 'report:reject')).toBe(false)
      expect(can(studentUser, 'report:assign')).toBe(false)
      expect(can(studentUser, 'report:status_update', ownReport)).toBe(false)
      expect(can(studentUser, 'master_data:manage')).toBe(false)
      expect(can(studentUser, 'user:manage')).toBe(false)
      expect(can(studentUser, 'audit:view')).toBe(false)
    })
  })

  describe('B. Maintenance Staff Permissions & Restrictions', () => {
    it('allows staff to view, update, and upload after photos on assigned reports', () => {
      expect(can(staffUser, 'report:view_all', ownReport)).toBe(true)
      expect(can(staffUser, 'report:status_update', ownReport)).toBe(true)
      expect(can(staffUser, 'report:upload_after', ownReport)).toBe(true)
      expect(can(staffUser, 'report:comment', ownReport)).toBe(true)
    })

    it('blocks staff from modifying unassigned reports', () => {
      expect(can(staffUser, 'report:view_all', otherReport)).toBe(false)
      expect(can(staffUser, 'report:status_update', otherReport)).toBe(false)
      expect(can(staffUser, 'report:upload_after', otherReport)).toBe(false)
      expect(can(staffUser, 'report:comment', otherReport)).toBe(false)
    })

    it('blocks staff from administrative and configuration management', () => {
      expect(can(staffUser, 'report:verify')).toBe(false)
      expect(can(staffUser, 'report:reject')).toBe(false)
      expect(can(staffUser, 'report:assign')).toBe(false)
      expect(can(staffUser, 'report:reopen', ownReport)).toBe(false)
      expect(can(staffUser, 'master_data:manage')).toBe(false)
      expect(can(staffUser, 'user:manage')).toBe(false)
    })
  })

  describe('C. Department Administrator Permissions & Scope Isolation', () => {
    it('allows department admin to verify, reject, assign reports within own department', () => {
      expect(can(deptAdminCivil, 'report:view_all', ownReport)).toBe(true)
      expect(can(deptAdminCivil, 'report:verify', ownReport)).toBe(true)
      expect(can(deptAdminCivil, 'report:reject', ownReport)).toBe(true)
      expect(can(deptAdminCivil, 'report:assign', ownReport)).toBe(true)
      expect(can(deptAdminCivil, 'report:prioritise', ownReport)).toBe(true)
    })

    it('strictly blocks department admin from accessing reports in another department (IDOR defense)', () => {
      expect(can(deptAdminCivil, 'report:view_all', otherDeptReport)).toBe(false)
      expect(can(deptAdminCivil, 'report:verify', otherDeptReport)).toBe(false)
      expect(can(deptAdminCivil, 'report:reject', otherDeptReport)).toBe(false)
      expect(can(deptAdminCivil, 'report:assign', otherDeptReport)).toBe(false)
      expect(can(deptAdminCivil, 'report:prioritise', otherDeptReport)).toBe(false)
    })

    it('blocks department admin from managing platform master data and super admin permissions', () => {
      expect(can(deptAdminCivil, 'master_data:manage')).toBe(false)
      expect(can(deptAdminCivil, 'campus.manage')).toBe(false)
      expect(can(deptAdminCivil, 'user:manage')).toBe(false)
      expect(can(deptAdminCivil, 'roles.assign')).toBe(false)
      expect(can(deptAdminCivil, 'audit:view')).toBe(false)
    })
  })

  describe('D. Super Administrator Global Governance', () => {
    it('allows super admin global authority across all departments and entities', () => {
      expect(can(superAdmin, 'report:view_all', otherDeptReport)).toBe(true)
      expect(can(superAdmin, 'report:verify', otherDeptReport)).toBe(true)
      expect(can(superAdmin, 'report:assign', otherDeptReport)).toBe(true)
      expect(can(superAdmin, 'master_data:manage')).toBe(true)
      expect(can(superAdmin, 'user:manage')).toBe(true)
      expect(can(superAdmin, 'roles.assign')).toBe(true)
      expect(can(superAdmin, 'audit:view')).toBe(true)
      expect(can(superAdmin, 'analytics:view')).toBe(true)
      expect(can(superAdmin, 'community:moderate')).toBe(true)
    })
  })

  describe('E. Account Status & Inactivity Killswitch', () => {
    it('immediately revokes all actions for suspended or inactive accounts', () => {
      expect(can(inactiveAdmin, 'report:view_all', ownReport)).toBe(false)
      expect(can(inactiveAdmin, 'report:verify', ownReport)).toBe(false)
      expect(can(inactiveAdmin, 'report:create')).toBe(false)
      expect(can(inactiveAdmin, 'community:create')).toBe(false)
    })
  })
})
