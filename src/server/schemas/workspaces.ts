import { paginationQuerySchema, uuidSchema } from './common'
import { userSummarySchema } from './users'
import { z } from './zod-openapi'

export const workspaceRoleSchema = z
  .enum(['owner', 'admin', 'member', 'viewer'])
  .openapi('WorkspaceRole')

export const workspaceIdParamSchema = z.object({
  workspaceId: uuidSchema,
})

export const memberIdParamSchema = z.object({
  workspaceId: uuidSchema,
  memberId: z.union([uuidSchema, z.literal('me')]),
})

export const createWorkspaceSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(60)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Slug must contain lowercase letters, numbers, and single hyphens',
      ),
    description: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()
  .openapi('CreateWorkspaceInput')

export const updateWorkspaceSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(60)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Slug must contain lowercase letters, numbers, and single hyphens',
      )
      .optional(),
    description: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()
  .refine(
    (data) => data.name !== undefined || data.slug !== undefined || data.description !== undefined,
    { message: 'At least one field must be provided' },
  )
  .openapi('UpdateWorkspaceInput')

export const listWorkspacesQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  sort: z.string().trim().max(40).optional(),
})

export const addMemberSchema = z
  .object({
    email: z.string().trim().email().toLowerCase().optional(),
    userId: z.string().trim().min(1).optional(),
    role: workspaceRoleSchema.default('member'),
  })
  .strict()
  .refine((data) => Boolean(data.email || data.userId), {
    message: 'Either email or userId must be provided',
  })
  .openapi('AddWorkspaceMemberInput')

export const updateMemberRoleSchema = z
  .object({
    role: workspaceRoleSchema,
  })
  .strict()
  .openapi('UpdateMemberRoleInput')

export const listMembersQuerySchema = paginationQuerySchema.extend({
  role: workspaceRoleSchema.optional(),
  q: z.string().trim().max(120).optional(),
})

export const listActivitiesQuerySchema = paginationQuerySchema.extend({
  entityType: z.enum(['workspace', 'member', 'project', 'task', 'comment', 'label']).optional(),
  actorId: z.string().trim().min(1).optional(),
})

export const workspaceSchema = z
  .object({
    id: uuidSchema,
    name: z.string(),
    slug: z.string(),
    description: z.string().nullable(),
    ownerId: z.string(),
    role: workspaceRoleSchema,
    memberCount: z.number().int().optional(),
    projectCount: z.number().int().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Workspace')

export const workspaceMemberSchema = z
  .object({
    id: uuidSchema,
    workspaceId: uuidSchema,
    userId: z.string(),
    role: workspaceRoleSchema,
    joinedAt: z.string().datetime(),
    user: userSummarySchema,
  })
  .openapi('WorkspaceMember')

export const activityLogSchema = z
  .object({
    id: uuidSchema,
    workspaceId: uuidSchema,
    actorId: z.string(),
    entityType: z.enum(['workspace', 'member', 'project', 'task', 'comment', 'label']),
    entityId: z.string(),
    action: z.string(),
    metadata: z.record(z.string(), z.unknown()),
    createdAt: z.string().datetime(),
    actor: userSummarySchema.optional(),
  })
  .openapi('ActivityLog')
