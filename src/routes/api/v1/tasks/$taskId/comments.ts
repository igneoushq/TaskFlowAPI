import { created, ok, parseJsonBody, parseQueryParams } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { createCommentSchema, listCommentsQuerySchema } from '@/server/schemas/comments'
import { taskIdParamSchema } from '@/server/schemas/tasks'
import { commentService } from '@/server/services/comment.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/tasks/$taskId/comments')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ request, params, context }) => {
        const { taskId } = taskIdParamSchema.parse(params)
        const query = listCommentsQuerySchema.parse(parseQueryParams(request))
        const result = await commentService.listByTask(taskId, context.user.id, query)
        return ok(result.items, context.requestId, { pagination: result.pagination })
      },
      POST: async ({ request, params, context }) => {
        const { taskId } = taskIdParamSchema.parse(params)
        const body = createCommentSchema.parse(await parseJsonBody(request))
        const comment = await commentService.create(taskId, context.user.id, body)
        return created(comment, context.requestId, {
          location: `/api/v1/comments/${comment.id}`,
        })
      },
    },
  },
})
