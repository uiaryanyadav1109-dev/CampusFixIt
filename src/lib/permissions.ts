/**
 * src/lib/permissions.ts
 *
 * THE ONLY place where roles are checked.
 * Every endpoint and service uses can() — never write if(user.role === ...) elsewhere.
 */

export type Role = 'REPORTER' | 'STAFF' | 'ADMIN' | 'SUPER_ADMIN'

export type SessionUser = {
  id: string
  name: string | null
  email: string
  role: Role
  departmentId: string | null
  isActive: boolean
}

/**
 * Actions that map to the permission matrix in docs/PRD.md and system security policies.
 */
export type Action =
  | 'report:create'
  | 'report:view_own'
  | 'report:view_all' // scope checked via resource
  | 'report:verify'
  | 'report:reject'
  | 'report:prioritise'
  | 'report:assign'
  | 'report:status_update' // scope checked via resource
  | 'report:upload_after' // scope checked via resource
  | 'report:reopen' // scope checked via resource
  | 'report:comment' // scope checked via resource
  | 'report:close'
  | 'master_data:manage'
  | 'analytics:view' // scope checked via resource
  | 'user:manage'
  | 'user:view'
  | 'audit:view'
  | 'community:create'
  | 'community:moderate'
  // Granular dot-notation aliases
  | 'reports.create'
  | 'reports.view.own'
  | 'reports.view.assigned'
  | 'reports.view.department'
  | 'reports.view.all'
  | 'reports.verify'
  | 'reports.assign'
  | 'reports.update_status'
  | 'reports.close'
  | 'users.view'
  | 'users.manage'
  | 'roles.assign'
  | 'analytics.view.department'
  | 'analytics.view.global'
  | 'community.create'
  | 'community.moderate'
  | 'campus.manage'
  | 'audit.view'

/**
 * Resource context for scope-aware checks.
 * Pass the relevant IDs from the resource being accessed.
 */
export type Resource = {
  reporterId?: string | null
  assigneeId?: string | null
  departmentId?: string | null
}

/**
 * can(user, action, resource?) → boolean
 *
 * Returns true if the user is allowed to perform action on resource.
 * When a resource is required for scope checks (e.g. report:view_own) and
 * is not provided, returns false.
 */
export function can(user: SessionUser, action: Action, resource?: Resource): boolean {
  // Inactive users can do nothing
  if (!user.isActive) return false

  const { role, id: userId, departmentId } = user

  switch (action) {
    // ------------------------------------------------------------------ create
    case 'report:create':
      return true // any signed-in user

    // ------------------------------------------------------------------ view own
    case 'report:view_own':
      return true // any signed-in user (scope enforced in query)

    // ------------------------------------------------------------------ view all
    case 'report:view_all':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        // ADMIN may view all reports in their own department
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      if (role === 'STAFF') {
        // STAFF may view only assigned reports
        if (!resource?.assigneeId) return false
        return resource.assigneeId === userId
      }
      return false

    // ------------------------------------------------------------------ verify / reject / prioritise
    case 'report:verify':
    case 'report:reject':
    case 'report:prioritise':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      return false

    // ------------------------------------------------------------------ assign
    case 'report:assign':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      return false

    // ------------------------------------------------------------------ status update / upload after
    case 'report:status_update':
    case 'report:upload_after':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      if (role === 'STAFF') {
        // Only the assigned staff member
        if (!resource?.assigneeId) return false
        return resource.assigneeId === userId
      }
      return false

    // ------------------------------------------------------------------ reopen
    case 'report:reopen':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      if (role === 'REPORTER' || role === 'STAFF') {
        // Reporter may reopen only their own report; STAFF may not reopen
        if (role === 'STAFF') return false
        if (!resource?.reporterId) return false
        return resource.reporterId === userId
      }
      return false

    // ------------------------------------------------------------------ comment
    case 'report:comment':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      if (role === 'STAFF') {
        if (!resource?.assigneeId) return false
        return resource.assigneeId === userId
      }
      if (role === 'REPORTER') {
        if (!resource?.reporterId) return false
        return resource.reporterId === userId
      }
      return false

    // ------------------------------------------------------------------ close
    case 'report:close':
    case 'reports.close':
      if (role === 'SUPER_ADMIN') return true
      if (role === 'ADMIN') {
        if (!resource?.departmentId || !departmentId) return false
        return resource.departmentId === departmentId
      }
      if (role === 'REPORTER') {
        if (!resource?.reporterId) return false
        return resource.reporterId === userId
      }
      return false

    // ------------------------------------------------------------------ master data & campus manage
    case 'master_data:manage':
    case 'campus.manage':
      return role === 'SUPER_ADMIN'

    // ------------------------------------------------------------------ analytics
    case 'analytics:view':
    case 'analytics.view.department':
      return role === 'ADMIN' || role === 'SUPER_ADMIN'
    case 'analytics.view.global':
      return role === 'SUPER_ADMIN'

    // ------------------------------------------------------------------ user manage & roles
    case 'user:manage':
    case 'users.manage':
    case 'roles.assign':
      return role === 'SUPER_ADMIN'

    // ------------------------------------------------------------------ user view (list)
    case 'user:view':
    case 'users.view':
      return role === 'ADMIN' || role === 'SUPER_ADMIN'

    // ------------------------------------------------------------------ audit
    case 'audit:view':
    case 'audit.view':
      return role === 'SUPER_ADMIN'

    // ------------------------------------------------------------------ community
    case 'community:create':
    case 'community.create':
      return true // all active users
    case 'community:moderate':
    case 'community.moderate':
      return role === 'ADMIN' || role === 'SUPER_ADMIN'

    // ------------------------------------------------------------------ dot-notation aliases
    case 'reports.create':
      return can(user, 'report:create', resource)
    case 'reports.view.own':
      return can(user, 'report:view_own', resource)
    case 'reports.view.all':
      return can(user, 'report:view_all', resource)
    case 'reports.view.assigned':
      return role === 'STAFF' ? resource?.assigneeId === userId : role === 'ADMIN' || role === 'SUPER_ADMIN'
    case 'reports.view.department':
      return role === 'SUPER_ADMIN' || (role === 'ADMIN' && (!resource?.departmentId || resource.departmentId === departmentId))
    case 'reports.verify':
      return can(user, 'report:verify', resource)
    case 'reports.assign':
      return can(user, 'report:assign', resource)
    case 'reports.update_status':
      return can(user, 'report:status_update', resource)

    default:
      return false
  }
}
