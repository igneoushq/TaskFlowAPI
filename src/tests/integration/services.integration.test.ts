import { auth } from '@/server/auth/auth'
import { checkDatabaseHealth, closeDatabase, db } from '@/server/db'
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/lib/errors'
import { activityService } from '@/server/services/activity.service'
import { commentService } from '@/server/services/comment.service'
import { labelService } from '@/server/services/label.service'
import { projectService } from '@/server/services/project.service'
import { taskService } from '@/server/services/task.service'
import { userService } from '@/server/services/user.service'
import { workspaceService } from '@/server/services/workspace.service'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const health = await checkDatabaseHealth()

describe.runIf(health.ok)('TaskFlow end-to-end PostgreSQL integration suite', () => {
  let ownerId: string
  let memberId: string
  let viewerId: string
  let outsiderId: string

  beforeAll(async () => {
    await db.execute(
      sql`TRUNCATE TABLE activity_logs, task_comments, task_labels, labels, tasks, projects, workspace_members, workspaces, sessions, accounts, verifications, jwks, users CASCADE`,
    )

    const [owner, member, viewer, outsider] = await Promise.all([
      auth.api.signUpEmail({
        body: { name: 'Owner User', email: 'owner@test.dev', password: 'Password123!' },
      }),
      auth.api.signUpEmail({
        body: { name: 'Member User', email: 'member@test.dev', password: 'Password123!' },
      }),
      auth.api.signUpEmail({
        body: { name: 'Viewer User', email: 'viewer@test.dev', password: 'Password123!' },
      }),
      auth.api.signUpEmail({
        body: { name: 'Outsider User', email: 'outsider@test.dev', password: 'Password123!' },
      }),
    ])

    ownerId = owner.user.id
    memberId = member.user.id
    viewerId = viewer.user.id
    outsiderId = outsider.user.id
  })

  afterAll(async () => {
    await closeDatabase()
  })

  it('enforces multi-tenant RBAC, atomic task numbers, last-owner protection, and soft-deletes', async () => {
    // 1. Workspace creation assigns owner automatically
    const ws = await workspaceService.create(ownerId, {
      name: 'Platform Core',
      slug: 'platform-core',
      description: 'Integration test workspace',
    })
    expect(ws.role).toBe('owner')

    // Profile shows workspaceCount = 1
    const profile = await userService.getProfile(ownerId)
    expect(profile.workspaceCount).toBe(1)

    // 2. Add member and viewer
    const addedMember = await workspaceService.addMember(ws.id, ownerId, {
      email: 'member@test.dev',
      role: 'member',
    })
    const addedViewer = await workspaceService.addMember(ws.id, ownerId, {
      email: 'viewer@test.dev',
      role: 'viewer',
    })
    expect(addedMember.role).toBe('member')
    expect(addedViewer.role).toBe('viewer')

    // 3. Protect last owner from demotion or removal (409)
    await expect(
      workspaceService.updateMemberRole(ws.id, 'me', ownerId, 'admin'),
    ).rejects.toBeInstanceOf(ConflictError)
    await expect(workspaceService.removeMember(ws.id, 'me', ownerId)).rejects.toBeInstanceOf(
      ConflictError,
    )

    // 4. Create project & verify viewer cannot create projects (403)
    await expect(
      projectService.create(ws.id, viewerId, { name: 'Blocked', key: 'BLK' }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    const project = await projectService.create(ws.id, memberId, {
      name: 'Core API',
      key: 'API',
    })
    expect(project.key).toBe('API')

    // 5. Anti-IDOR: outsider cannot read project directly
    await expect(projectService.getById(project.id, outsiderId)).rejects.toBeInstanceOf(
      ForbiddenError,
    )

    // 6. Labels & atomic task numbers (API-1, API-2)
    const label = await labelService.create(ws.id, memberId, {
      name: 'Backend',
      color: '#3B6E9C',
    })

    const task1 = await taskService.create(project.id, memberId, {
      title: 'Implement auth middleware',
      status: 'in_progress',
      priority: 'high',
      assigneeId: memberId,
      position: 0,
      labelIds: [label.id],
    })
    const task2 = await taskService.create(project.id, ownerId, {
      title: 'Write OpenAPI schema',
      status: 'todo',
      priority: 'urgent',
      position: 1,
    })
    expect(task1.code).toBe('API-1')
    expect(task2.code).toBe('API-2')
    expect(task1.labels).toHaveLength(1)

    // Anti-IDOR: outsider cannot read task directly
    await expect(taskService.getById(task1.id, outsiderId)).rejects.toBeInstanceOf(ForbiddenError)

    // 7. Filtering, sorting & pagination
    const urgentTasks = await taskService.listByProject(project.id, viewerId, {
      page: 1,
      limit: 10,
      priority: 'urgent',
    })
    expect(urgentTasks.items).toHaveLength(1)
    expect(urgentTasks.items[0]?.code).toBe('API-2')

    // 8. Comments: member creates & edits own; cannot edit someone else's
    const comment = await commentService.create(task1.id, memberId, {
      content: 'Initial draft ready.',
    })
    await expect(
      commentService.update(comment.id, ownerId, { content: 'Hijack' }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    const edited = await commentService.update(comment.id, memberId, {
      content: 'Reviewed and merged.',
    })
    expect(edited.content).toBe('Reviewed and merged.')

    // 9. Soft delete task -> subsequent getById returns 404
    await taskService.softDelete(task2.id, ownerId)
    await expect(taskService.getById(task2.id, ownerId)).rejects.toBeInstanceOf(NotFoundError)

    // 10. Activity logs captured
    const activities = await activityService.listByWorkspace(ws.id, ownerId, {
      page: 1,
      limit: 50,
    })
    expect(activities.items.length).toBeGreaterThanOrEqual(5)
  })
})
