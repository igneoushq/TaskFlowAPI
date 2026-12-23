import { db } from '@/server/db'
import { users, workspaceMembers, workspaces } from '@/server/db/schema'
import { NotFoundError } from '@/server/lib/errors'
import { and, count, eq, isNull } from 'drizzle-orm'

export const userService = {
  async getProfile(userId: string) {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
    if (!user) {
      throw new NotFoundError('User not found')
    }

    const [wsCount] = await db
      .select({ total: count() })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(and(eq(workspaceMembers.userId, userId), isNull(workspaces.deletedAt)))

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image,
      workspaceCount: wsCount?.total ?? 0,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    }
  },

  async updateProfile(userId: string, input: { name?: string; image?: string | null }) {
    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    }
    if (input.name !== undefined) updates.name = input.name
    if (input.image !== undefined) updates.image = input.image

    const [updated] = await db.update(users).set(updates).where(eq(users.id, userId)).returning()

    if (!updated) {
      throw new NotFoundError('User not found')
    }

    return this.getProfile(userId)
  },
}
