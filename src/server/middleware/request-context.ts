import { randomUUID } from 'node:crypto'
import { logger } from '@/server/lib/logger'
import { fail } from '@/server/lib/response'
import { createMiddleware } from '@tanstack/react-start'
import { buildCorsHeaders, createPreflightResponse } from './cors'

export const requestContextMiddleware = createMiddleware().server(async ({ next, request }) => {
  const requestId =
    request.headers.get('x-request-id')?.trim() ||
    `req_${randomUUID().replace(/-/g, '').slice(0, 16)}`
  const start = performance.now()
  const corsHeaders = buildCorsHeaders(request)

  if (request.method === 'OPTIONS') {
    return createPreflightResponse(request, requestId)
  }

  try {
    const result = await next({
      context: {
        requestId,
      },
    })

    if (result?.response instanceof Response) {
      const responseHeaders = new Headers(result.response.headers)
      for (const [key, value] of Object.entries(corsHeaders)) {
        if (!responseHeaders.has(key)) {
          responseHeaders.set(key, value)
        }
      }
      responseHeaders.set('X-Request-Id', requestId)

      const durationMs = Math.round(performance.now() - start)
      logger.info(
        {
          requestId,
          method: request.method,
          path: new URL(request.url).pathname,
          status: result.response.status,
          durationMs,
        },
        'HTTP request completed',
      )

      return {
        ...result,
        response: new Response(result.response.body, {
          status: result.response.status,
          statusText: result.response.statusText,
          headers: responseHeaders,
        }),
      }
    }

    return result
  } catch (err) {
    const errorResponse = fail(err, requestId, corsHeaders)
    const durationMs = Math.round(performance.now() - start)
    logger.warn(
      {
        requestId,
        method: request.method,
        path: new URL(request.url).pathname,
        status: errorResponse.status,
        durationMs,
      },
      'HTTP request failed',
    )
    return errorResponse
  }
})
