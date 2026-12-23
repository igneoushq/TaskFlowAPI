import { db } from '@/server/db'
import { labels, taskLabels } from '@/server/db/schema'
import { BadRequestError } from '@/server/lib/errors'
import { and, asc, eq } from 'drizzle-orm'
import { recordActivity } from './activity.service'
import { requireLabelAccess, requireTaskAccess, requireWorkspaceAccess } from './rbac.service'

export const labelService = {
  async listByWorkspace(workspaceId: string, userId: string) {
    await requireWorkspaceAccess(workspaceId, userId, 'viewer')

    const rows = await db
      .select()
      .from(labels)
      .where(eq(labels.workspaceId, workspaceId))
      .orderBy(asc(labels.name))

    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.workspaceId,
      name: row.name,
      color: row.color,
      createdAt: row.createdAt.toISOString(),
    }))
  },

  async create(workspaceId: string, userId: string, input: { name: string; color: string }) {
    await requireWorkspaceAccess(workspaceId, userId, 'member')

    const [createdLabel] = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(labels)
        .values({
          workspaceId,
          name: input.name,
          color: input.color,
        })
        .returning()

      await recordActivity(tx, {
        workspaceId,
        actorId: userId,
        entityType: 'label',
        entityId: inserted[0]!.id,
        action: 'label.created',
        metadata: { name: input.name, color: input.color },
      })

      return inserted
    })

    return {
      id: createdLabel!.id,
      workspaceId: createdLabel!.workspaceId,
      name: createdLabel!.name,
      color: createdLabel!.color,
      createdAt: createdLabel!.createdAt.toISOString(),
    }
  },

  async update(labelId: string, userId: string, input: { name?: string; color?: string }) {
    const { label } = await requireLabelAccess(labelId, userId, 'admin')

    const updates: Partial<typeof labels.$inferInsert> = {}
    if (input.name !== undefined) updates.name = input.name
    if (input.color !== undefined) updates.color = input.color

    const [updated] = await db.transaction(async (tx) => {
      const rows = await tx.update(labels).set(updates).where(eq(labels.id, labelId)).returning()
      await recordActivity(tx, {
        workspaceId: label.workspaceId,
        actorId: userId,
        entityType: 'label',
        entityId: labelId,
        action: 'label.updated',
        metadata: input as Record<string, unknown>,
      })
      return rows
    })

    return {
      id: updated!.id,
      workspaceId: updated!.workspaceId,
      name: updated!.name,
      color: updated!.color,
      createdAt: updated!.createdAt.toISOString(),
    }
  },

  async remove(labelId: string, userId: string) {
    const { label } = await requireLabelAccess(labelId, userId, 'admin')

    await db.transaction(async (tx) => {
      await tx.delete(labels).where(eq(labels.id, labelId))
      await recordActivity(tx, {
        workspaceId: label.workspaceId,
        actorId: userId,
        entityType: 'label',
        entityId: labelId,
        action: 'label.deleted',
        metadata: { name: label.name },
      })
    })
  },

  async attachToTask(taskId: string, labelId: string, userId: string) {
    const [{ project }, { label }] = await Promise.all([
      requireTaskAccess(taskId, userId, 'member'),
      requireLabelAccess(labelId, userId, 'member'),
    ])

    if (project.workspaceId !== label.workspaceId) {
      throw new BadRequestError('Label must belong to the same workspace as the task')
    }

    const [existing] = await db
      .select()
      .from(taskLabels)
      .where(and(eq(taskLabels.taskId, taskId), eq(taskLabels.labelId, labelId)))
      .limit(1)

    if (existing) {
      return { attached: false, taskId, labelId }
    }

    await db.insert(taskLabels).values({ taskId, labelId }).onConflictDoNothing()
    return { attached: true, taskId, labelId }
  },

  async detachFromTask(taskId: string, labelId: string, userId: string) {
    await requireTaskAccess(taskId, userId, 'member')
    await db
      .delete(taskLabels)
      .where(and(eq(taskLabels.taskId, taskId), eq(taskLabels.labelId, labelId)))
  },
}
