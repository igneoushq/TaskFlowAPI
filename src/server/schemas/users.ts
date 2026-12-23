import { z } from './zod-openapi'

export const userSummarySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    email: z.string().email(),
    image: z.string().nullable(),
  })
  .openapi('UserSummary')

export const userProfileSchema = userSummarySchema
  .extend({
    emailVerified: z.boolean(),
    workspaceCount: z.number().int(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('UserProfile')

export const updateUserProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    image: z.string().url().max(1000).nullable().optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.image !== undefined, {
    message: 'At least one field (name or image) must be provided',
  })
  .openapi('UpdateUserProfileInput')
