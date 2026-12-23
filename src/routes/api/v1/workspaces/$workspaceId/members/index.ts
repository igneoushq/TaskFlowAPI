import { created, ok, parseJsonBody, parseQueryParams } from '@/server/lib/response'
import { authMiddleware } from '@/server/middleware/auth'
import { apiRateLimitMiddleware } from '@/server/middleware/rate-limit'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import {
  addMemberSchema,
  listMembersQuerySchema,
  workspaceIdParamSchema,
} from '@/server/schemas/workspaces'
import { workspaceService } from '@/server/services/workspace.service'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/members/')({
  server: {
    middleware: [requestContextMiddleware, apiRateLimitMiddleware, authMiddleware],
    handlers: {
      GET: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const query = listMembersQuerySchema.parse(parseQueryParams(request))
        const result = await workspaceService.listMembers(workspaceId, context.user.id, query)
        return ok(result.items, context.requestId, { pagination: result.pagination })
      },
      POST: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const body = addMemberSchema.parse(await parseJsonBody(request))
        const member = await workspaceService.addMember(workspaceId, context.user.id, body)
        return created(member, context.requestId, {
          location: `/api/v1/workspaces/${workspaceId}/members/${member.id}`,
        })
      },
    },
  },
})
