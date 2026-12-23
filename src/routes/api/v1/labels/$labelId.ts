import { noContent, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { labelIdParamSchema, updateLabelSchema } from '@/server/schemas/labels'
import { labelService } from '@/server/services/label.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/labels/$labelId')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      PATCH: async ({ request, params, context }) => {
        const { labelId } = labelIdParamSchema.parse(params)
        const body = updateLabelSchema.parse(await parseJsonBody(request))
        const updated = await labelService.update(labelId, context.user.id, body)
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { labelId } = labelIdParamSchema.parse(params)
        await labelService.remove(labelId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
