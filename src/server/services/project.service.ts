import { db } from '@/server/db'
import { type ProjectStatus, projects, tasks } from '@/server/db/schema'
import { buildPaginationMeta, getOffset, parseSortParam } from '@/server/lib/pagination'
import { and, asc, count, desc, eq, ilike, isNull, or } from 'drizzle-orm'
import { recordActivity } from './activity.service'
import { requireProjectAccess, requireWorkspaceAccess } from './rbac.service'

const PROJECT_SORT_FIELDS = ['createdAt', 'updatedAt', 'name', 'key'] as const

export const projectService = {
  async listByWorkspace(
    workspaceId: string,
    userId: string,
    query: { page: number; limit: number; status?: ProjectStatus; q?: string; sort?: string },
  ) {
    await requireWorkspaceAccess(workspaceId, userId, 'viewer')

    const conditions = [eq(projects.workspaceId, workspaceId), isNull(projects.deletedAt)]
    if (query.status) {
      conditions.push(eq(projects.status, query.status))
    }
    if (query.q) {
      const pattern = `%${query.q}%`
      conditions.push(
        or(
          ilike(projects.name, pattern),
          ilike(projects.key, pattern),
          ilike(projects.description, pattern),
        )!,
      )
    }

    const whereClause = and(...conditions)
    const offset = getOffset(query)
    const { field, direction } = parseSortParam(query.sort, PROJECT_SORT_FIELDS, 'createdAt')
    const orderColumn =
      field === 'name'
        ? projects.name
        : field === 'key'
          ? projects.key
          : field === 'updatedAt'
            ? projects.updatedAt
            : projects.createdAt
    const orderExpr = direction === 'asc' ? asc(orderColumn) : desc(orderColumn)

    const [totalRow] = await db.select({ total: count() }).from(projects).where(whereClause)
    const rows = await db
      .select()
      .from(projects)
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(query.limit)
      .offset(offset)

    return {
      items: rows.map((row) => ({
        id: row.id,
        workspaceId: row.workspaceId,
        key: row.key,
        name: row.name,
        description: row.description,
        status: row.status,
        taskCounter: row.taskCounter,
        createdBy: row.createdBy,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
      pagination: buildPaginationMeta(query, totalRow?.total ?? 0),
    }
  },

  async create(
    workspaceId: string,
    userId: string,
    input: { name: string; key: string; description?: string | null },
  ) {
    await requireWorkspaceAccess(workspaceId, userId, 'member')

    const createdProject = await db.transaction(async (tx) => {
      const [project] = await tx
        .insert(projects)
        .values({
          workspaceId,
          key: input.key,
          name: input.name,
          description: input.description ?? null,
          createdBy: userId,
        })
        .returning()

      if (!project) {
        throw new Error('Failed to create project')
      }

      await recordActivity(tx, {
        workspaceId,
        actorId: userId,
        entityType: 'project',
        entityId: project.id,
        action: 'project.created',
        metadata: { key: project.key, name: project.name },
      })

      return project
    })

    return {
      id: createdProject.id,
      workspaceId: createdProject.workspaceId,
      key: createdProject.key,
      name: createdProject.name,
      description: createdProject.description,
      status: createdProject.status,
      taskCounter: createdProject.taskCounter,
      createdBy: createdProject.createdBy,
      taskCounts: {
        backlog: 0,
        todo: 0,
        in_progress: 0,
        in_review: 0,
        done: 0,
        cancelled: 0,
      },
      createdAt: createdProject.createdAt.toISOString(),
      updatedAt: createdProject.updatedAt.toISOString(),
    }
  },

  async getById(projectId: string, userId: string) {
    const { project } = await requireProjectAccess(projectId, userId, 'viewer')

    const statusRows = await db
      .select({
        status: tasks.status,
        total: count(),
      })
      .from(tasks)
      .where(and(eq(tasks.projectId, projectId), isNull(tasks.deletedAt)))
      .groupBy(tasks.status)

    const taskCounts: Record<string, number> = {
      backlog: 0,
      todo: 0,
      in_progress: 0,
      in_review: 0,
      done: 0,
      cancelled: 0,
    }
    for (const row of statusRows) {
      taskCounts[row.status] = row.total
    }

    return {
      id: project.id,
      workspaceId: project.workspaceId,
      key: project.key,
      name: project.name,
      description: project.description,
      status: project.status,
      taskCounter: project.taskCounter,
      createdBy: project.createdBy,
      taskCounts,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    }
  },

  async update(
    projectId: string,
    userId: string,
    input: { name?: string; description?: string | null; status?: ProjectStatus },
  ) {
    const { project } = await requireProjectAccess(projectId, userId, 'admin')

    const updates: Partial<typeof projects.$inferInsert> = {
      updatedAt: new Date(),
    }
    if (input.name !== undefined) updates.name = input.name
    if (input.description !== undefined) updates.description = input.description
    if (input.status !== undefined) updates.status = input.status

    await db.transaction(async (tx) => {
      await tx.update(projects).set(updates).where(eq(projects.id, projectId))
      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'project',
        entityId: projectId,
        action: 'project.updated',
        metadata: input as Record<string, unknown>,
      })
    })

    return this.getById(projectId, userId)
  },

  async softDelete(projectId: string, userId: string) {
    const { project } = await requireProjectAccess(projectId, userId, 'admin')

    await db.transaction(async (tx) => {
      await tx
        .update(projects)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(projects.id, projectId))

      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'project',
        entityId: projectId,
        action: 'project.deleted',
        metadata: { key: project.key, name: project.name },
      })
    })
  },
}
