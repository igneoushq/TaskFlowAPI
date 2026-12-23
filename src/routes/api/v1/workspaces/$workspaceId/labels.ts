import { created, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { createLabelSchema } from '@/server/schemas/labels'
import { workspaceIdParamSchema } from '@/server/schemas/workspaces'
import { labelService } from '@/server/services/label.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/labels')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const items = await labelService.listByWorkspace(workspaceId, context.user.id)
        return ok(items, context.requestId)
      },
      POST: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const body = createLabelSchema.parse(await parseJsonBody(request))
        const label = await labelService.create(workspaceId, context.user.id, body)
        return created(label, context.requestId, {
          location: `/api/v1/labels/${label.id}`,
        })
      },
    },
  },
})
