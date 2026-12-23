import { db } from '@/server/db'
import { taskComments, users } from '@/server/db/schema'
import { ForbiddenError } from '@/server/lib/errors'
import { buildPaginationMeta, getOffset } from '@/server/lib/pagination'
import { and, asc, count, eq, isNull } from 'drizzle-orm'
import { recordActivity } from './activity.service'
import { canDeleteComment, requireCommentAccess, requireTaskAccess } from './rbac.service'

export const commentService = {
  async listByTask(taskId: string, userId: string, query: { page: number; limit: number }) {
    await requireTaskAccess(taskId, userId, 'viewer')

    const whereClause = and(eq(taskComments.taskId, taskId), isNull(taskComments.deletedAt))
    const offset = getOffset(query)

    const [totalRow] = await db.select({ total: count() }).from(taskComments).where(whereClause)
    const rows = await db
      .select({
        id: taskComments.id,
        taskId: taskComments.taskId,
        authorId: taskComments.authorId,
        content: taskComments.content,
        createdAt: taskComments.createdAt,
        updatedAt: taskComments.updatedAt,
        author: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(taskComments)
      .innerJoin(users, eq(taskComments.authorId, users.id))
      .where(whereClause)
      .orderBy(asc(taskComments.createdAt))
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

  async create(taskId: string, userId: string, input: { content: string }) {
    const { project, task } = await requireTaskAccess(taskId, userId, 'member')

    const [createdComment] = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(taskComments)
        .values({
          taskId,
          authorId: userId,
          content: input.content,
        })
        .returning()

      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'comment',
        entityId: inserted[0]!.id,
        action: 'comment.created',
        metadata: { taskId, taskCode: `${project.key}-${task.taskNumber}` },
      })

      return inserted
    })

    const [author] = await db
      .select({ id: users.id, name: users.name, email: users.email, image: users.image })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    return {
      id: createdComment!.id,
      taskId: createdComment!.taskId,
      authorId: createdComment!.authorId,
      content: createdComment!.content,
      author,
      createdAt: createdComment!.createdAt.toISOString(),
      updatedAt: createdComment!.updatedAt.toISOString(),
    }
  },

  async update(commentId: string, userId: string, input: { content: string }) {
    const { comment, project } = await requireCommentAccess(commentId, userId, 'member')

    if (comment.authorId !== userId) {
      throw new ForbiddenError('Only the comment author can edit this comment')
    }

    const [updated] = await db.transaction(async (tx) => {
      const rows = await tx
        .update(taskComments)
        .set({ content: input.content, updatedAt: new Date() })
        .where(eq(taskComments.id, commentId))
        .returning()

      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'comment',
        entityId: commentId,
        action: 'comment.updated',
        metadata: { taskId: comment.taskId },
      })

      return rows
    })

    const [author] = await db
      .select({ id: users.id, name: users.name, email: users.email, image: users.image })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    return {
      id: updated!.id,
      taskId: updated!.taskId,
      authorId: updated!.authorId,
      content: updated!.content,
      author,
      createdAt: updated!.createdAt.toISOString(),
      updatedAt: updated!.updatedAt.toISOString(),
    }
  },

  async softDelete(commentId: string, userId: string) {
    const { comment, project, membership } = await requireCommentAccess(commentId, userId, 'viewer')

    if (!canDeleteComment(membership.role, userId, comment.authorId)) {
      throw new ForbiddenError(
        'Only the comment author or workspace admins can delete this comment',
      )
    }

    await db.transaction(async (tx) => {
      await tx
        .update(taskComments)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(taskComments.id, commentId))

      await recordActivity(tx, {
        workspaceId: project.workspaceId,
        actorId: userId,
        entityType: 'comment',
        entityId: commentId,
        action: 'comment.deleted',
        metadata: { taskId: comment.taskId },
      })
    })
  },
}
