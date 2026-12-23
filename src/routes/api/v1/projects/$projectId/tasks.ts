import { created, ok, parseJsonBody, parseQueryParams } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { projectIdParamSchema } from '@/server/schemas/projects'
import { createTaskSchema, listTasksQuerySchema } from '@/server/schemas/tasks'
import { taskService } from '@/server/services/task.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/projects/$projectId/tasks')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ request, params, context }) => {
        const { projectId } = projectIdParamSchema.parse(params)
        const query = listTasksQuerySchema.parse(parseQueryParams(request))
        const result = await taskService.listByProject(projectId, context.user.id, query)
        return ok(result.items, context.requestId, { pagination: result.pagination })
      },
      POST: async ({ request, params, context }) => {
        const { projectId } = projectIdParamSchema.parse(params)
        const body = createTaskSchema.parse(await parseJsonBody(request))
        const task = await taskService.create(projectId, context.user.id, body)
        return created(task, context.requestId, {
          location: `/api/v1/tasks/${task.id}`,
        })
      },
    },
  },
})
