import { noContent, ok, parseJsonBody } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { memberIdParamSchema, updateMemberRoleSchema } from '@/server/schemas/workspaces'
import { workspaceService } from '@/server/services/workspace.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/members/$memberId')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      PATCH: async ({ request, params, context }) => {
        const { workspaceId, memberId } = memberIdParamSchema.parse(params)
        const body = updateMemberRoleSchema.parse(await parseJsonBody(request))
        const updated = await workspaceService.updateMemberRole(
          workspaceId,
          memberId,
          context.user.id,
          body.role,
        )
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { workspaceId, memberId } = memberIdParamSchema.parse(params)
        await workspaceService.removeMember(workspaceId, memberId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
