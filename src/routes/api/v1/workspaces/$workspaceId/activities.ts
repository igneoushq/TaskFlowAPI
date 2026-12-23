import { ok, parseQueryParams } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { listActivitiesQuerySchema, workspaceIdParamSchema } from '@/server/schemas/workspaces'
import { activityService } from '@/server/services/activity.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/activities')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const query = listActivitiesQuerySchema.parse(parseQueryParams(request))
        const result = await activityService.listByWorkspace(workspaceId, context.user.id, query)
        return ok(result.items, context.requestId, { pagination: result.pagination })
      },
    },
  },
})
