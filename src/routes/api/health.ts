import { checkDatabaseHealth } from '@/server/db'
import { ok } from '@/server/lib/response'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/health')({
  server: {
    middleware: [requestContextMiddleware],
    handlers: {
      GET: async ({ context }) => {
        const database = await checkDatabaseHealth()
        const status = database.ok ? 'ok' : 'degraded'
        return ok(
          {
            status,
            uptimeSeconds: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
            database,
          },
          context.requestId,
          { status: database.ok ? 200 : 503 },
        )
      },
    },
  },
})
