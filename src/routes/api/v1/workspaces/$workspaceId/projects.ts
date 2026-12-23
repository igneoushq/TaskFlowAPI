import { created, ok, parseJsonBody, parseQueryParams } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { createProjectSchema, listProjectsQuerySchema } from '@/server/schemas/projects'
import { workspaceIdParamSchema } from '@/server/schemas/workspaces'
import { projectService } from '@/server/services/project.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/projects')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const query = listProjectsQuerySchema.parse(parseQueryParams(request))
        const result = await projectService.listByWorkspace(workspaceId, context.user.id, query)
        return ok(result.items, context.requestId, { pagination: result.pagination })
      },
      POST: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const body = createProjectSchema.parse(await parseJsonBody(request))
        const project = await projectService.create(workspaceId, context.user.id, body)
        return created(project, context.requestId, {
          location: `/api/v1/projects/${project.id}`,
        })
      },
    },
  },
})
