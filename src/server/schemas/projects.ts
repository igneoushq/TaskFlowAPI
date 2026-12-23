import { paginationQuerySchema, uuidSchema } from './common'
import { z } from './zod-openapi'

export const projectStatusSchema = z
  .enum(['active', 'completed', 'archived'])
  .openapi('ProjectStatus')

export const projectIdParamSchema = z.object({
  projectId: uuidSchema,
})

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    key: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z][A-Z0-9]{1,9}$/,
        'Project key must start with A-Z and be 2-10 uppercase alphanumeric characters',
      ),
    description: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()
  .openapi('CreateProjectInput')

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    status: projectStatusSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined || data.description !== undefined || data.status !== undefined,
    { message: 'At least one field must be provided' },
  )
  .openapi('UpdateProjectInput')

export const listProjectsQuerySchema = paginationQuerySchema.extend({
  status: projectStatusSchema.optional(),
  q: z.string().trim().max(120).optional(),
  sort: z.string().trim().max(40).optional(),
})

export const projectSchema = z
  .object({
    id: uuidSchema,
    workspaceId: uuidSchema,
    key: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    status: projectStatusSchema,
    taskCounter: z.number().int(),
    createdBy: z.string(),
    taskCounts: z.record(z.string(), z.number().int()).optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Project')
