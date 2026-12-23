import { noContent, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { projectIdParamSchema, updateProjectSchema } from '@/server/schemas/projects'
import { projectService } from '@/server/services/project.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/projects/$projectId/')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ params, context }) => {
        const { projectId } = projectIdParamSchema.parse(params)
        const project = await projectService.getById(projectId, context.user.id)
        return ok(project, context.requestId)
      },
      PATCH: async ({ request, params, context }) => {
        const { projectId } = projectIdParamSchema.parse(params)
        const body = updateProjectSchema.parse(await parseJsonBody(request))
        const updated = await projectService.update(projectId, context.user.id, body)
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { projectId } = projectIdParamSchema.parse(params)
        await projectService.softDelete(projectId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
