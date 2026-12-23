import { paginationQuerySchema, uuidSchema } from './common'
import { userSummarySchema } from './users'
import { z } from './zod-openapi'

export const taskStatusSchema = z
  .enum(['backlog', 'todo', 'in_progress', 'in_review', 'done', 'cancelled'])
  .openapi('TaskStatus')

export const taskPrioritySchema = z
  .enum(['low', 'medium', 'high', 'urgent'])
  .openapi('TaskPriority')

export const taskIdParamSchema = z.object({
  taskId: uuidSchema,
})

export const labelSchema = z
  .object({
    id: uuidSchema,
    workspaceId: uuidSchema,
    name: z.string(),
    color: z.string(),
    createdAt: z.string().datetime(),
  })
  .openapi('Label')

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(240),
    description: z.string().trim().max(10000).nullable().optional(),
    status: taskStatusSchema.default('todo'),
    priority: taskPrioritySchema.default('medium'),
    assigneeId: z.string().trim().min(1).nullable().optional(),
    dueDate: z.string().datetime().nullable().optional(),
    position: z.number().int().min(0).default(0),
    labelIds: z.array(uuidSchema).max(20).optional(),
  })
  .strict()
  .openapi('CreateTaskInput')

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(240).optional(),
    description: z.string().trim().max(10000).nullable().optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: z.string().trim().min(1).nullable().optional(),
    dueDate: z.string().datetime().nullable().optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.status !== undefined ||
      data.priority !== undefined ||
      data.assigneeId !== undefined ||
      data.dueDate !== undefined ||
      data.position !== undefined,
    { message: 'At least one field must be provided' },
  )
  .openapi('UpdateTaskInput')

export const listTasksQuerySchema = paginationQuerySchema.extend({
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  assigneeId: z.string().trim().min(1).optional(),
  labelId: uuidSchema.optional(),
  dueBefore: z.string().datetime().optional(),
  dueAfter: z.string().datetime().optional(),
  q: z.string().trim().max(160).optional(),
  sort: z.string().trim().max(40).optional(),
})

export const taskSchema = z
  .object({
    id: uuidSchema,
    projectId: uuidSchema,
    taskNumber: z.number().int(),
    code: z.string(),
    title: z.string(),
    description: z.string().nullable(),
    status: taskStatusSchema,
    priority: taskPrioritySchema,
    assigneeId: z.string().nullable(),
    reporterId: z.string(),
    dueDate: z.string().datetime().nullable(),
    position: z.number().int(),
    labels: z.array(labelSchema).optional(),
    assignee: userSummarySchema.nullable().optional(),
    reporter: userSummarySchema.optional(),
    commentCount: z.number().int().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Task')
