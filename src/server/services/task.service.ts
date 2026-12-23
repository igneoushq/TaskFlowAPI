import { db } from '@/server/db'
import {
  type TaskPriority,
  type TaskStatus,
  labels,
  projects,
  taskComments,
  taskLabels,
  tasks,
  users,
} from '@/server/db/schema'
import { BadRequestError, ForbiddenError } from '@/server/lib/errors'
import { buildPaginationMeta, getOffset, parseSortParam } from '@/server/lib/pagination'
import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { recordActivity } from './activity.service'
import {
  canDeleteTask,
  isWorkspaceMember,
  requireProjectAccess,
  requireTaskAccess,
} from './rbac.service'

const TASK_SORT_FIELDS = [
  'position',
  'createdAt',
  'updatedAt',
  'dueDate',
  'priority',
  'taskNumber',
] as const

async function hydrateTasks(rows: (typeof tasks.$inferSelect)[], projectKey: string) {
  if (rows.length === 0) return []

  const taskIds = rows.map((r) => r.id)
  const userIds = Array.from(
    new Set(
      rows.flatMap((r) => [r.reporterId, r.assigneeId]).filter((id): id is string => Boolean(id)),
    ),
  )

  const [labelRows, userRows, commentCountRows] = await Promise.all([
    db
      .select({
        taskId: taskLabels.taskId,
        label: labels,
      })
      .from(taskLabels)
      .innerJoin(labels, eq(taskLabels.labelId, labels.id))
      .where(inArray(taskLabels.taskId, taskIds)),
    userIds.length > 0
      ? db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            image: users.image,
          })
          .from(users)
          .where(inArray(users.id, userIds))
      : Promise.resolve([]),
    db
      .select({
        taskId: taskComments.taskId,
        total: count(),
      })
      .from(taskComments)
      .where(and(inArray(taskComments.taskId, taskIds), isNull(taskComments.deletedAt)))
      .groupBy(taskComments.taskId),
  ])

  const userMap = new Map(userRows.map((u) => [u.id, u]))
  const commentCountMap = new Map(commentCountRows.map((c) => [c.taskId, c.total]))
  const labelsByTask = new Map<
    string,
    { id: string; workspaceId: string; name: string; color: string; createdAt: string }[]
  >()

  for (const row of labelRows) {
    const existing = labelsByTask.get(row.taskId) ?? []
    existing.push({
      id: row.label.id,
      workspaceId: row.label.workspaceId,
      name: row.label.name,
      color: row.label.color,
      createdAt: row.label.createdAt.toISOString(),
    })
    labelsByTask.set(row.taskId, existing)
  }

  return rows.map((row) => ({
    id: row.id,
    projectId: row.projectId,
    taskNumber: row.taskNumber,
    code: `${projectKey}-${row.taskNumber}`,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assigneeId: row.assigneeId,
    reporterId: row.reporterId,
    dueDate: row.dueDate ? row.dueDate.toISOString() : null,
    position: row.position,
    labels: labelsByTask.get(row.id) ?? [],
    assignee: row.assigneeId ? (userMap.get(row.assigneeId) ?? null) : null,
    reporter: userMap.get(row.reporterId),
    commentCount: commentCountMap.get(row.id) ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }))
}

export const taskService = {
  async listByProject(
    projectId: string,
    userId: string,
    query: {
      page: number
      limit: number
      status?: TaskStatus
      priority?: TaskPriority
      assigneeId?: string
      labelId?: string
      dueBefore?: string
      dueAfter?: string
      q?: string
      sort?: string
    },
  ) {
    const { project } = await requireProjectAccess(projectId, userId, 'viewer')

    const conditions = [eq(tasks.projectId, projectId), isNull(tasks.deletedAt)]
    if (query.status) conditions.push(eq(tasks.status, query.status))
    if (query.priority) conditions.push(eq(tasks.priority, query.priority))
    if (query.assigneeId) conditions.push(eq(tasks.assigneeId, query.assigneeId))
    if (query.dueBefore) conditions.push(lte(tasks.dueDate, new Date(query.dueBefore)))
    if (query.dueAfter) conditions.push(gte(tasks.dueDate, new Date(query.dueAfter)))
    if (query.q) {
      const pattern = `%${query.q}%`
      conditions.push(or(ilike(tasks.title, pattern), ilike(tasks.description, pattern))!)
    }

    if (query.labelId) {
      const matchingLabelTasks = await db
        .select({ taskId: taskLabels.taskId })
        .from(taskLabels)
        .where(eq(taskLabels.labelId, query.labelId))
      const matchingIds = matchingLabelTasks.map((r) => r.taskId)
      if (matchingIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta(query, 0),
        }
      }
      conditions.push(inArray(tasks.id, matchingIds))
    }

    const whereClause = and(...conditions)
    const offset = getOffset(query)
    const { field, direction } = parseSortParam(query.sort, TASK_SORT_FIELDS, 'position', 'asc')

    const orderExpr = (() => {
      if (field === 'priority') {
        const rankSql = sql`CASE ${tasks.priority} WHEN 'urgent' THEN 4 WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END`
        return direction === 'asc' ? asc(rankSql) : desc(rankSql)
      }
      const col =
        field === 'createdAt'
          ? tasks.createdAt
          : field === 'updatedAt'
            ? tasks.updatedAt
            : field === 'dueDate'
              ? tasks.dueDate
              : field === 'taskNumber'
                ? tasks.taskNumber
                : tasks.position
      return direction === 'asc' ? asc(col) : desc(col)
    })()

    const [totalRow] = await db.select({ total: count() }).from(tasks).where(whereClause)
    const rows = await db
      .select()
      .from(tasks)
      .where(whereClause)
      .orderBy(orderExpr, desc(tasks.createdAt))
      .limit(query.limit)
      .offset(offset)

    const items = await hydrateTasks(rows, project.key)
    return {
      items,
      pagination: buildPaginationMeta(query, totalRow?.total ?? 0),
    }
  },

  async create(
    projectId: string,
    userId: string,
    input: {
      title: string
      description?: string | null
      status: TaskStatus
      priority: TaskPriority
      assigneeId?: string | null
      dueDate?: string | null
      position: number
      labelIds?: string[]
    },
  ) {
    const { project } = await requireProjectAccess(projectId, userId, 'member')

    if (input.assigneeId) {
      const memberOk = await isWorkspaceMember(project.workspaceId, input.assigneeId)
      if (!memberOk) {
        throw new BadRequestError('Assignee must be an active member of this workspace')
      }
    }

    const uniqueLabelIds = input.labelIds ? Array.from(new Set(input.labelIds)) : []
    if (uniqueLabelIds.length > 0) {
      const workspaceLabels = await db
        .select({ id: labels.id })
        .from(labels)
        .where(and(eq(labels.workspaceId, project.workspaceId), inArray(labels.id, uniqueLabelIds)))
      if (workspaceLabels.length !== uniqueLabelIds.length) {
        throw new BadRequestError('All labels must belong to the same workspace as the project')
      }
    }

    const createdTask = await db.transaction(async (tx) => {
      const [counterRow] = await tx
        .update(projects)
        .set({
          taskCounter: sql`${projects.taskCounter} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(projects.id, projectId))
        .returning({ taskCounter: projects.taskCounter })

      if (!counterRow) {
        throw new Error('Failed to increment project task counter')
      }

      const [inserted] = await tx
        .insert(tasks)
        .values({
          projectId,
          taskNumber: counterRow.taskCounter,
          title: input.title,
          description: input.description ?? null,
          status: input.status,
          priority: input.priority,
          assigneeId: input.assigneeId ?? null,
          reporterId: userId,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          position: input.position,
        })
        .returning()

      if (!inserted) {
        throw new Error('Failed to create task')
      }

      if (uniqueLabelIds.length > 0) {
        await tx
          .insert(taskLabels)
          .values(uniqueLabelIds.map((labelId) => ({ taskId: inserted.id, labelId })))
          .onConflictDoNothing()
      }

      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'task',
        entityId: inserted.id,
        action: 'task.created',
        metadata: {
          code: `${project.key}-${inserted.taskNumber}`,
          title: inserted.title,
          status: inserted.status,
          priority: inserted.priority,
        },
      })

      return inserted
    })

    const [hydrated] = await hydrateTasks([createdTask], project.key)
    return hydrated!
  },

  async getById(taskId: string, userId: string) {
    const { task, project } = await requireTaskAccess(taskId, userId, 'viewer')
    const [hydrated] = await hydrateTasks([task], project.key)
    return hydrated!
  },

  async update(
    taskId: string,
    userId: string,
    input: {
      title?: string
      description?: string | null
      status?: TaskStatus
      priority?: TaskPriority
      assigneeId?: string | null
      dueDate?: string | null
      position?: number
    },
  ) {
    const { task, project } = await requireTaskAccess(taskId, userId, 'member')

    if (input.assigneeId) {
      const memberOk = await isWorkspaceMember(project.workspaceId, input.assigneeId)
      if (!memberOk) {
        throw new BadRequestError('Assignee must be an active member of this workspace')
      }
    }

    const updates: Partial<typeof tasks.$inferInsert> = {
      updatedAt: new Date(),
    }
    const diff: Record<string, { from: unknown; to: unknown }> = {}

    if (input.title !== undefined && input.title !== task.title) {
      updates.title = input.title
      diff.title = { from: task.title, to: input.title }
    }
    if (input.description !== undefined && input.description !== task.description) {
      updates.description = input.description
      diff.description = { from: task.description, to: input.description }
    }
    if (input.status !== undefined && input.status !== task.status) {
      updates.status = input.status
      diff.status = { from: task.status, to: input.status }
    }
    if (input.priority !== undefined && input.priority !== task.priority) {
      updates.priority = input.priority
      diff.priority = { from: task.priority, to: input.priority }
    }
    if (input.assigneeId !== undefined && input.assigneeId !== task.assigneeId) {
      updates.assigneeId = input.assigneeId
      diff.assigneeId = { from: task.assigneeId, to: input.assigneeId }
    }
    if (input.dueDate !== undefined) {
      const nextDueDate = input.dueDate ? new Date(input.dueDate) : null
      updates.dueDate = nextDueDate
      diff.dueDate = {
        from: task.dueDate ? task.dueDate.toISOString() : null,
        to: nextDueDate ? nextDueDate.toISOString() : null,
      }
    }
    if (input.position !== undefined && input.position !== task.position) {
      updates.position = input.position
      diff.position = { from: task.position, to: input.position }
    }

    const updatedTask = await db.transaction(async (tx) => {
      const [row] = await tx.update(tasks).set(updates).where(eq(tasks.id, taskId)).returning()
      if (!row) {
        throw new Error('Failed to update task')
      }

      if (Object.keys(diff).length > 0) {
        await recordActivity(tx, {
          workspaceId: project.workspaceId,
          actorId: userId,
          entityType: 'task',
          entityId: taskId,
          action: 'task.updated',
          metadata: {
            code: `${project.key}-${task.taskNumber}`,
            changes: diff,
          },
        })
      }

      return row
    })

    const [hydrated] = await hydrateTasks([updatedTask], project.key)
    return hydrated!
  },

  async softDelete(taskId: string, userId: string) {
    const { task, project, membership } = await requireTaskAccess(taskId, userId, 'member')

    if (!canDeleteTask(membership.role, userId, task.reporterId)) {
      throw new ForbiddenError('Only admins, owners, or the task reporter can delete this task')
    }

    await db.transaction(async (tx) => {
      await tx
        .update(tasks)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(tasks.id, taskId))

      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'task',
        entityId: taskId,
        action: 'task.deleted',
        metadata: { code: `${project.key}-${task.taskNumber}`, title: task.title },
      })
    })
  },
}
