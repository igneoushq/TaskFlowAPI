import { created, noContent, ok } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { taskLabelParamsSchema } from '@/server/schemas/labels'
import { labelService } from '@/server/services/label.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/tasks/$taskId/labels/$labelId')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      POST: async ({ params, context }) => {
        const { taskId, labelId } = taskLabelParamsSchema.parse(params)
        const result = await labelService.attachToTask(taskId, labelId, context.user.id)
        if (result.attached) {
          return created({ taskId, labelId }, context.requestId)
        }
        return ok({ taskId, labelId, alreadyAttached: true }, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { taskId, labelId } = taskLabelParamsSchema.parse(params)
        await labelService.detachFromTask(taskId, labelId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
