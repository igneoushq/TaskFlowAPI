import { type Database, db } from '@/server/db'
import { type ActivityEntityType, activityLogs, users } from '@/server/db/schema'
import { buildPaginationMeta, getOffset } from '@/server/lib/pagination'
import { and, count, desc, eq } from 'drizzle-orm'
import { requireWorkspaceAccess } from './rbac.service'

type DbOrTx = Pick<Database, 'insert'>

export async function recordActivity(
  executor: DbOrTx,
  input: {
    workspaceId: string
    actorId: string
    entityType: ActivityEntityType
    entityId: string
    action: string
    metadata?: Record<string, unknown>
  },
) {
  await executor.insert(activityLogs).values({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    entityType: input.entityType,
    entityId: input.entityId,
    action: input.action,
    metadata: input.metadata ?? {},
  })
}

export const activityService = {
  async listByWorkspace(
    workspaceId: string,
    userId: string,
    query: {
      page: number
      limit: number
      entityType?: ActivityEntityType
      actorId?: string
    },
  ) {
    await requireWorkspaceAccess(workspaceId, userId, 'viewer')

    const conditions = [eq(activityLogs.workspaceId, workspaceId)]
    if (query.entityType) {
      conditions.push(eq(activityLogs.entityType, query.entityType))
    }
    if (query.actorId) {
      conditions.push(eq(activityLogs.actorId, query.actorId))
    }

    const whereClause = and(...conditions)
    const offset = getOffset(query)

    const [totalRow] = await db.select({ total: count() }).from(activityLogs).where(whereClause)
    const rows = await db
      .select({
        id: activityLogs.id,
        workspaceId: activityLogs.workspaceId,
        actorId: activityLogs.actorId,
        entityType: activityLogs.entityType,
        entityId: activityLogs.entityId,
        action: activityLogs.action,
        metadata: activityLogs.metadata,
        createdAt: activityLogs.createdAt,
        actor: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(activityLogs)
      .innerJoin(users, eq(activityLogs.actorId, users.id))
      .where(whereClause)
      .orderBy(desc(activityLogs.createdAt))
      .limit(query.limit)
      .offset(offset)

    return {
      items: rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
      pagination: buildPaginationMeta(query, totalRow?.total ?? 0),
    }
  },
}
