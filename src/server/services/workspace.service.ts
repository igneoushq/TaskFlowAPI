import { db } from '@/server/db'
import {
  type WorkspaceRole,
  projects,
  users,
  workspaceMembers,
  workspaces,
} from '@/server/db/schema'
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/lib/errors'
import { buildPaginationMeta, getOffset, parseSortParam } from '@/server/lib/pagination'
import { and, asc, count, desc, eq, ilike, isNull, or } from 'drizzle-orm'
import { recordActivity } from './activity.service'
import {
  canAssignRole,
  canModifyMember,
  hasMinimumRole,
  requireWorkspaceAccess,
} from './rbac.service'

const WORKSPACE_SORT_FIELDS = ['createdAt', 'updatedAt', 'name'] as const

export const workspaceService = {
  async list(userId: string, query: { page: number; limit: number; q?: string; sort?: string }) {
    const conditions = [eq(workspaceMembers.userId, userId), isNull(workspaces.deletedAt)]
    if (query.q) {
      const pattern = `%${query.q}%`
      conditions.push(or(ilike(workspaces.name, pattern), ilike(workspaces.slug, pattern))!)
    }

    const whereClause = and(...conditions)
    const offset = getOffset(query)
    const { field, direction } = parseSortParam(query.sort, WORKSPACE_SORT_FIELDS, 'createdAt')
    const orderColumn =
      field === 'name'
        ? workspaces.name
        : field === 'updatedAt'
          ? workspaces.updatedAt
          : workspaces.createdAt
    const orderExpr = direction === 'asc' ? asc(orderColumn) : desc(orderColumn)

    const [totalRow] = await db
      .select({ total: count() })
      .from(workspaces)
      .innerJoin(workspaceMembers, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(whereClause)

    const rows = await db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        description: workspaces.description,
        ownerId: workspaces.ownerId,
        role: workspaceMembers.role,
        createdAt: workspaces.createdAt,
        updatedAt: workspaces.updatedAt,
      })
      .from(workspaces)
      .innerJoin(workspaceMembers, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(query.limit)
      .offset(offset)

    return {
      items: rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
      pagination: buildPaginationMeta(query, totalRow?.total ?? 0),
    }
  },

  async create(userId: string, input: { name: string; slug: string; description?: string | null }) {
    const createdWorkspace = await db.transaction(async (tx) => {
      const [ws] = await tx
        .insert(workspaces)
        .values({
          name: input.name,
          slug: input.slug,
          description: input.description ?? null,
          ownerId: userId,
        })
        .returning()

      if (!ws) {
        throw new Error('Failed to create workspace')
      }

      await tx.insert(workspaceMembers).values({
        workspaceId: ws.id,
        userId,
        role: 'owner',
      })

      await recordActivity(tx, {
        workspaceId: ws.id,
        actorId: userId,
        entityType: 'workspace',
        entityId: ws.id,
        action: 'workspace.created',
        metadata: { name: ws.name, slug: ws.slug },
      })

      return ws
    })

    return {
      id: createdWorkspace.id,
      name: createdWorkspace.name,
      slug: createdWorkspace.slug,
      description: createdWorkspace.description,
      ownerId: createdWorkspace.ownerId,
      role: 'owner' as WorkspaceRole,
      memberCount: 1,
      projectCount: 0,
      createdAt: createdWorkspace.createdAt.toISOString(),
      updatedAt: createdWorkspace.updatedAt.toISOString(),
    }
  },

  async getById(workspaceId: string, userId: string) {
    const { workspace, membership } = await requireWorkspaceAccess(workspaceId, userId, 'viewer')

    const [[memberCountRow], [projectCountRow]] = await Promise.all([
      db
        .select({ total: count() })
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, workspaceId)),
      db
        .select({ total: count() })
        .from(projects)
        .where(and(eq(projects.workspaceId, workspaceId), isNull(projects.deletedAt))),
    ])

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      description: workspace.description,
      ownerId: workspace.ownerId,
      role: membership.role,
      memberCount: memberCountRow?.total ?? 0,
      projectCount: projectCountRow?.total ?? 0,
      createdAt: workspace.createdAt.toISOString(),
      updatedAt: workspace.updatedAt.toISOString(),
    }
  },

  async update(
    workspaceId: string,
    userId: string,
    input: { name?: string; slug?: string; description?: string | null },
  ) {
    await requireWorkspaceAccess(workspaceId, userId, 'admin')

    const updates: Partial<typeof workspaces.$inferInsert> = {
      updatedAt: new Date(),
    }
    if (input.name !== undefined) updates.name = input.name
    if (input.slug !== undefined) updates.slug = input.slug
    if (input.description !== undefined) updates.description = input.description

    await db.transaction(async (tx) => {
      await tx.update(workspaces).set(updates).where(eq(workspaces.id, workspaceId))
      await recordActivity(tx, {
        workspaceId,
        actorId: userId,
        entityType: 'workspace',
        entityId: workspaceId,
        action: 'workspace.updated',
        metadata: input as Record<string, unknown>,
      })
    })

    return this.getById(workspaceId, userId)
  },

  async softDelete(workspaceId: string, userId: string) {
    await requireWorkspaceAccess(workspaceId, userId, 'owner')

    await db.transaction(async (tx) => {
      await tx
        .update(workspaces)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(workspaces.id, workspaceId))

      await recordActivity(tx, {
        workspaceId,
        actorId: userId,
        entityType: 'workspace',
        entityId: workspaceId,
        action: 'workspace.deleted',
      })
    })
  },

  async listMembers(
    workspaceId: string,
    userId: string,
    query: { page: number; limit: number; role?: WorkspaceRole; q?: string },
  ) {
    await requireWorkspaceAccess(workspaceId, userId, 'viewer')

    const conditions = [eq(workspaceMembers.workspaceId, workspaceId)]
    if (query.role) {
      conditions.push(eq(workspaceMembers.role, query.role))
    }
    if (query.q) {
      const pattern = `%${query.q}%`
      conditions.push(or(ilike(users.name, pattern), ilike(users.email, pattern))!)
    }

    const whereClause = and(...conditions)
    const offset = getOffset(query)

    const [totalRow] = await db
      .select({ total: count() })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(whereClause)

    const rows = await db
      .select({
        id: workspaceMembers.id,
        workspaceId: workspaceMembers.workspaceId,
        userId: workspaceMembers.userId,
        role: workspaceMembers.role,
        joinedAt: workspaceMembers.joinedAt,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(whereClause)
      .orderBy(asc(workspaceMembers.joinedAt))
      .limit(query.limit)
      .offset(offset)

    return {
      items: rows.map((row) => ({
        ...row,
        joinedAt: row.joinedAt.toISOString(),
      })),
      pagination: buildPaginationMeta(query, totalRow?.total ?? 0),
    }
  },

  async addMember(
    workspaceId: string,
    actorUserId: string,
    input: { email?: string; userId?: string; role: WorkspaceRole },
  ) {
    const { membership } = await requireWorkspaceAccess(workspaceId, actorUserId, 'admin')

    if (!canAssignRole(membership.role, input.role)) {
      throw new ForbiddenError('Only workspace owners can assign the owner role')
    }

    const [targetUser] = await db
      .select()
      .from(users)
      .where(input.userId ? eq(users.id, input.userId) : eq(users.email, input.email!))
      .limit(1)

    if (!targetUser) {
      throw new NotFoundError('Target user not found')
    }

    const [existing] = await db
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, targetUser.id),
        ),
      )
      .limit(1)

    if (existing) {
      throw new ConflictError('User is already a member of this workspace')
    }

    const [createdMember] = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(workspaceMembers)
        .values({
          workspaceId,
          userId: targetUser.id,
          role: input.role,
        })
        .returning()

      await recordActivity(tx, {
        workspaceId,
        actorId: actorUserId,
        entityType: 'member',
        entityId: inserted[0]!.id,
        action: 'member.added',
        metadata: { userId: targetUser.id, email: targetUser.email, role: input.role },
      })

      return inserted
    })

    return {
      id: createdMember!.id,
      workspaceId: createdMember!.workspaceId,
      userId: createdMember!.userId,
      role: createdMember!.role,
      joinedAt: createdMember!.joinedAt.toISOString(),
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        image: targetUser.image,
      },
    }
  },

  async updateMemberRole(
    workspaceId: string,
    memberId: string,
    actorUserId: string,
    newRole: WorkspaceRole,
  ) {
    const { membership: actorMembership } = await requireWorkspaceAccess(
      workspaceId,
      actorUserId,
      'admin',
    )

    const targetCondition =
      memberId === 'me'
        ? and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.userId, actorUserId),
          )
        : and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId))

    const [target] = await db
      .select({
        id: workspaceMembers.id,
        workspaceId: workspaceMembers.workspaceId,
        userId: workspaceMembers.userId,
        role: workspaceMembers.role,
        joinedAt: workspaceMembers.joinedAt,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(targetCondition)
      .limit(1)

    if (!target) {
      throw new NotFoundError('Workspace member not found')
    }

    if (!canModifyMember(actorMembership.role, target.role, newRole)) {
      throw new ForbiddenError('You do not have permission to change this member role')
    }

    if (target.role === 'owner' && newRole !== 'owner') {
      const [ownerCount] = await db
        .select({ total: count() })
        .from(workspaceMembers)
        .where(
          and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.role, 'owner')),
        )

      if ((ownerCount?.total ?? 0) <= 1) {
        throw new ConflictError('Workspace must retain at least one owner')
      }
    }

    const [updated] = await db.transaction(async (tx) => {
      const rows = await tx
        .update(workspaceMembers)
        .set({ role: newRole })
        .where(eq(workspaceMembers.id, target.id))
        .returning()

      await recordActivity(tx, {
        workspaceId,
        actorId: actorUserId,
        entityType: 'member',
        entityId: target.id,
        action: 'member.role_updated',
        metadata: { previousRole: target.role, newRole },
      })

      return rows
    })

    return {
      id: updated!.id,
      workspaceId: updated!.workspaceId,
      userId: updated!.userId,
      role: updated!.role,
      joinedAt: updated!.joinedAt.toISOString(),
      user: target.user,
    }
  },

  async removeMember(workspaceId: string, memberId: string, actorUserId: string) {
    const { membership: actorMembership } = await requireWorkspaceAccess(
      workspaceId,
      actorUserId,
      'viewer',
    )

    const targetCondition =
      memberId === 'me'
        ? and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.userId, actorUserId),
          )
        : and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId))

    const [target] = await db.select().from(workspaceMembers).where(targetCondition).limit(1)

    if (!target) {
      throw new NotFoundError('Workspace member not found')
    }

    const isSelf = target.userId === actorUserId
    if (!isSelf) {
      if (!hasMinimumRole(actorMembership.role, 'admin')) {
        throw new ForbiddenError('Only admins or owners can remove other members')
      }
      if (!canModifyMember(actorMembership.role, target.role)) {
        throw new ForbiddenError('Admins cannot remove workspace owners')
      }
    }

    if (target.role === 'owner') {
      const [ownerCount] = await db
        .select({ total: count() })
        .from(workspaceMembers)
        .where(
          and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.role, 'owner')),
        )

      if ((ownerCount?.total ?? 0) <= 1) {
        throw new ConflictError('Cannot remove the last owner of a workspace')
      }
    }

    await db.transaction(async (tx) => {
      await tx.delete(workspaceMembers).where(eq(workspaceMembers.id, target.id))
      await recordActivity(tx, {
        workspaceId,
        actorId: actorUserId,
        entityType: 'member',
        entityId: target.id,
        action: isSelf ? 'member.left' : 'member.removed',
        metadata: { userId: target.userId, role: target.role },
      })
    })
  },
}
