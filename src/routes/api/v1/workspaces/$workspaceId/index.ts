import { noContent, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { updateWorkspaceSchema, workspaceIdParamSchema } from '@/server/schemas/workspaces'
import { workspaceService } from '@/server/services/workspace.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const workspace = await workspaceService.getById(workspaceId, context.user.id)
        return ok(workspace, context.requestId)
      },
      PATCH: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const body = updateWorkspaceSchema.parse(await parseJsonBody(request))
        const updated = await workspaceService.update(workspaceId, context.user.id, body)
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        await workspaceService.softDelete(workspaceId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
