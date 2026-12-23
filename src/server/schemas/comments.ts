import { paginationQuerySchema, uuidSchema } from './common'
import { userSummarySchema } from './users'
import { z } from './zod-openapi'

export const commentIdParamSchema = z.object({
  commentId: uuidSchema,
})

export const createCommentSchema = z
  .object({
    content: z.string().trim().min(1).max(5000),
  })
  .strict()
  .openapi('CreateCommentInput')

export const updateCommentSchema = z
  .object({
    content: z.string().trim().min(1).max(5000),
  })
  .strict()
  .openapi('UpdateCommentInput')

export const listCommentsQuerySchema = paginationQuerySchema

export const commentSchema = z
  .object({
    id: uuidSchema,
    taskId: uuidSchema,
    authorId: z.string(),
    content: z.string(),
    author: userSummarySchema.optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('TaskComment')
