import {
  canAssignRole,
  canDeleteComment,
  canDeleteTask,
  canModifyMember,
  hasMinimumRole,
} from '@/server/services/rbac.service'
import { describe, expect, it } from 'vitest'

describe('RBAC policy rules', () => {
  it('enforces role hierarchy correctly', () => {
    expect(hasMinimumRole('owner', 'owner')).toBe(true)
    expect(hasMinimumRole('owner', 'admin')).toBe(true)
    expect(hasMinimumRole('admin', 'owner')).toBe(false)
    expect(hasMinimumRole('admin', 'member')).toBe(true)
    expect(hasMinimumRole('member', 'admin')).toBe(false)
    expect(hasMinimumRole('member', 'viewer')).toBe(true)
    expect(hasMinimumRole('viewer', 'member')).toBe(false)
    expect(hasMinimumRole('viewer', 'viewer')).toBe(true)
  })

  it('restricts owner role assignment to owners only', () => {
    expect(canAssignRole('owner', 'owner')).toBe(true)
    expect(canAssignRole('admin', 'admin')).toBe(true)
    expect(canAssignRole('admin', 'owner')).toBe(false)
    expect(canAssignRole('member', 'viewer')).toBe(false)
  })

  it('prevents admins from modifying owners or promoting to owner', () => {
    expect(canModifyMember('owner', 'owner', 'admin')).toBe(true)
    expect(canModifyMember('admin', 'owner', 'member')).toBe(false)
    expect(canModifyMember('admin', 'member', 'owner')).toBe(false)
    expect(canModifyMember('admin', 'member', 'admin')).toBe(true)
    expect(canModifyMember('member', 'viewer', 'member')).toBe(false)
  })

  it('allows task deletion by admins/owners or the task reporter', () => {
    expect(canDeleteTask('owner', 'u1', 'u2')).toBe(true)
    expect(canDeleteTask('admin', 'u1', 'u2')).toBe(true)
    expect(canDeleteTask('member', 'u2', 'u2')).toBe(true)
    expect(canDeleteTask('member', 'u1', 'u2')).toBe(false)
    expect(canDeleteTask('viewer', 'u2', 'u2')).toBe(false)
  })

  it('allows comment deletion by author or admin/owner', () => {
    expect(canDeleteComment('admin', 'u1', 'u2')).toBe(true)
    expect(canDeleteComment('member', 'u2', 'u2')).toBe(true)
    expect(canDeleteComment('member', 'u1', 'u2')).toBe(false)
  })
})
