import { noContent, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { taskIdParamSchema, updateTaskSchema } from '@/server/schemas/tasks'
import { taskService } from '@/server/services/task.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/tasks/$taskId/')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ params, context }) => {
        const { taskId } = taskIdParamSchema.parse(params)
        const task = await taskService.getById(taskId, context.user.id)
        return ok(task, context.requestId)
      },
      PATCH: async ({ request, params, context }) => {
        const { taskId } = taskIdParamSchema.parse(params)
        const body = updateTaskSchema.parse(await parseJsonBody(request))
        const updated = await taskService.update(taskId, context.user.id, body)
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { taskId } = taskIdParamSchema.parse(params)
        await taskService.softDelete(taskId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
