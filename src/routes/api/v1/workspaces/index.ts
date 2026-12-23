import { created, ok, parseJsonBody, parseQueryParams } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { createWorkspaceSchema, listWorkspacesQuerySchema } from '@/server/schemas/workspaces'
import { workspaceService } from '@/server/services/workspace.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ request, context }) => {
        const query = listWorkspacesQuerySchema.parse(parseQueryParams(request))
        const result = await workspaceService.list(context.user.id, query)
        return ok(result.items, context.requestId, { pagination: result.pagination })
      },
      POST: async ({ request, context }) => {
        const body = createWorkspaceSchema.parse(await parseJsonBody(request))
        const workspace = await workspaceService.create(context.user.id, body)
        return created(workspace, context.requestId, {
          location: `/api/v1/workspaces/${workspace.id}`,
        })
      },
    },
  },
})
