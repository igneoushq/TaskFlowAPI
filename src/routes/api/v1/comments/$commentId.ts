import { noContent, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { commentIdParamSchema, updateCommentSchema } from '@/server/schemas/comments'
import { commentService } from '@/server/services/comment.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/comments/$commentId')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      PATCH: async ({ request, params, context }) => {
        const { commentId } = commentIdParamSchema.parse(params)
        const body = updateCommentSchema.parse(await parseJsonBody(request))
        const updated = await commentService.update(commentId, context.user.id, body)
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { commentId } = commentIdParamSchema.parse(params)
        await commentService.softDelete(commentId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
