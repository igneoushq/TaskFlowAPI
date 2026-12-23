import { db } from '@/server/db'
import {
  type WorkspaceRole,
  labels,
  projects,
  taskComments,
  tasks,
  workspaceMembers,
  workspaces,
} from '@/server/db/schema'
import { ForbiddenError, NotFoundError } from '@/server/lib/errors'
import { and, eq, isNull } from 'drizzle-orm'

const ROLE_RANK: Record<WorkspaceRole, number> = {
  viewer: 1,
  member: 2,
  admin: 3,
  owner: 4,
}

export function hasMinimumRole(actualRole: WorkspaceRole, minimumRole: WorkspaceRole): boolean {
  return ROLE_RANK[actualRole] >= ROLE_RANK[minimumRole]
}

export function canAssignRole(actorRole: WorkspaceRole, targetRole: WorkspaceRole): boolean {
  if (actorRole === 'owner') return true
  if (actorRole === 'admin') return targetRole !== 'owner'
  return false
}

export function canModifyMember(
  actorRole: WorkspaceRole,
  targetCurrentRole: WorkspaceRole,
  targetNewRole?: WorkspaceRole,
): boolean {
  if (actorRole === 'owner') return true
  if (actorRole === 'admin') {
    if (targetCurrentRole === 'owner') return false
    if (targetNewRole && targetNewRole === 'owner') return false
    return true
  }
  return false
}

export function canDeleteTask(
  actorRole: WorkspaceRole,
  actorUserId: string,
  reporterId: string,
): boolean {
  if (hasMinimumRole(actorRole, 'admin')) return true
  if (actorRole === 'member' && actorUserId === reporterId) return true
  return false
}

export function canDeleteComment(
  actorRole: WorkspaceRole,
  actorUserId: string,
  authorId: string,
): boolean {
  if (hasMinimumRole(actorRole, 'admin')) return true
  return actorUserId === authorId
}

export async function requireWorkspaceAccess(
  workspaceId: string,
  userId: string,
  minimumRole: WorkspaceRole = 'viewer',
) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(and(eq(workspaces.id, workspaceId), isNull(workspaces.deletedAt)))
    .limit(1)

  if (!workspace) {
    throw new NotFoundError('Workspace not found')
  }

  const [membership] = await db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1)

  if (!membership) {
    throw new ForbiddenError('You do not have access to this workspace')
  }

  if (!hasMinimumRole(membership.role, minimumRole)) {
    throw new ForbiddenError(`Requires workspace role '${minimumRole}' or higher`)
  }

  return { workspace, membership }
}

export async function requireProjectAccess(
  projectId: string,
  userId: string,
  minimumRole: WorkspaceRole = 'viewer',
) {
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)))
    .limit(1)

  if (!project) {
    throw new NotFoundError('Project not found')
  }

  const access = await requireWorkspaceAccess(project.workspaceId, userId, minimumRole)
  return { ...access, project }
}

export async function requireTaskAccess(
  taskId: string,
  userId: string,
  minimumRole: WorkspaceRole = 'viewer',
) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt)))
    .limit(1)

  if (!task) {
    throw new NotFoundError('Task not found')
  }

  const access = await requireProjectAccess(task.projectId, userId, minimumRole)
  return { ...access, task }
}

export async function requireLabelAccess(
  labelId: string,
  userId: string,
  minimumRole: WorkspaceRole = 'viewer',
) {
  const [label] = await db.select().from(labels).where(eq(labels.id, labelId)).limit(1)

  if (!label) {
    throw new NotFoundError('Label not found')
  }

  const access = await requireWorkspaceAccess(label.workspaceId, userId, minimumRole)
  return { ...access, label }
}

export async function requireCommentAccess(
  commentId: string,
  userId: string,
  minimumRole: WorkspaceRole = 'viewer',
) {
  const [comment] = await db
    .select()
    .from(taskComments)
    .where(and(eq(taskComments.id, commentId), isNull(taskComments.deletedAt)))
    .limit(1)

  if (!comment) {
    throw new NotFoundError('Comment not found')
  }

  const access = await requireTaskAccess(comment.taskId, userId, minimumRole)
  return { ...access, comment }
}

export async function isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1)
  return Boolean(row)
}
