import { ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { updateUserProfileSchema } from '@/server/schemas/users'
import { userService } from '@/server/services/user.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/users/me')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ context }) => {
        const profile = await userService.getProfile(context.user.id)
        return ok(profile, context.requestId)
      },
      PATCH: async ({ request, context }) => {
        const body = updateUserProfileSchema.parse(await parseJsonBody(request))
        const updated = await userService.updateProfile(context.user.id, body)
        return ok(updated, context.requestId)
      },
    },
  },
})
