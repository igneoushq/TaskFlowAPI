import { uuidSchema } from './common'
import { z } from './zod-openapi'

export const labelIdParamSchema = z.object({
  labelId: uuidSchema,
})

export const taskLabelParamsSchema = z.object({
  taskId: uuidSchema,
  labelId: uuidSchema,
})

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/

export const createLabelSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    color: z
      .string()
      .regex(hexColorRegex, 'Color must be a valid #RRGGBB hex string')
      .default('#D97757'),
  })
  .strict()
  .openapi('CreateLabelInput')

export const updateLabelSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    color: z.string().regex(hexColorRegex, 'Color must be a valid #RRGGBB hex string').optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.color !== undefined, {
    message: 'At least one field must be provided',
  })
  .openapi('UpdateLabelInput')
