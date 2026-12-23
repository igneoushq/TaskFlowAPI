import { z } from './zod-openapi'

export const uuidSchema = z.string().uuid('Must be a valid UUID')

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const paginationMetaSchema = z
  .object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
  })
  .openapi('PaginationMeta')

export const responseMetaSchema = z
  .object({
    requestId: z.string(),
    pagination: paginationMetaSchema.optional(),
  })
  .openapi('ResponseMeta')

export const fieldErrorDetailSchema = z.object({
  field: z.string(),
  message: z.string(),
})

export const errorResponseSchema = z
  .object({
    error: z.object({
      code: z.enum([
        'BAD_REQUEST',
        'INVALID_JSON',
        'UNAUTHORIZED',
        'FORBIDDEN',
        'NOT_FOUND',
        'CONFLICT',
        'VALIDATION_ERROR',
        'RATE_LIMITED',
        'INTERNAL_ERROR',
      ]),
      message: z.string(),
      details: z.array(fieldErrorDetailSchema).optional(),
      requestId: z.string(),
    }),
  })
  .openapi('ErrorResponse')

export function createDataResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    meta: z.object({ requestId: z.string() }),
  })
}

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    data: z.array(itemSchema),
    meta: z.object({
      requestId: z.string(),
      pagination: paginationMetaSchema,
    }),
  })
}
