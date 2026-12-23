import { requestContextMiddleware } from '@/server/middleware/request-context'
import { generateOpenApiDocument } from '@/server/openapi/registry'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/openapi.json')({
  server: {
    middleware: [requestContextMiddleware],
    handlers: {
      GET: async ({ context }) => {
        const spec = generateOpenApiDocument()
        return new Response(JSON.stringify(spec, null, 2), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache',
            'X-Request-Id': context.requestId,
          },
        })
      },
    },
  },
})
