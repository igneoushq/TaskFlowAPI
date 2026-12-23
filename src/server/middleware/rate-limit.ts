import { getEnv } from '@/server/lib/env'
import { RateLimitError } from '@/server/lib/errors'
import { createMiddleware } from '@tanstack/react-start'

interface RateBucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, RateBucket>()

export function resetRateLimiter(): void {
  buckets.clear()
}

function getClientKey(request: Request, prefix: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const realIp = request.headers.get('x-real-ip')?.trim()
  const authHeader = request.headers.get('authorization')?.slice(0, 32)
  const ip = forwarded || realIp || 'local'
  return `${prefix}:${authHeader || ip}`
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): { allowed: boolean; limit: number; remaining: number; retryAfterSeconds: number } {
  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return {
      allowed: true,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    }
  }

  existing.count += 1
  const remaining = Math.max(0, maxRequests - existing.count)
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
  return {
    allowed: existing.count <= maxRequests,
    limit: maxRequests,
    remaining,
    retryAfterSeconds,
  }
}

export function createRateLimitMiddleware(options: {
  keyPrefix: string
  maxRequests: number
  windowMs: number
}) {
  return createMiddleware().server(async ({ next, request }) => {
    if (getEnv().NODE_ENV === 'test') {
      return next()
    }
    const key = getClientKey(request, options.keyPrefix)
    const status = checkRateLimit(key, options.maxRequests, options.windowMs)
    if (!status.allowed) {
      throw new RateLimitError(status.retryAfterSeconds)
    }
    const result = await next()
    if (result?.response instanceof Response) {
      const headers = new Headers(result.response.headers)
      headers.set('X-RateLimit-Limit', String(status.limit))
      headers.set('X-RateLimit-Remaining', String(status.remaining))
      return {
        ...result,
        response: new Response(result.response.body, {
          status: result.response.status,
          statusText: result.response.statusText,
          headers,
        }),
      }
    }
    return result
  })
}

export const authRateLimitMiddleware = createRateLimitMiddleware({
  keyPrefix: 'auth',
  maxRequests: 10,
  windowMs: 60_000,
})

export const apiRateLimitMiddleware = createRateLimitMiddleware({
  keyPrefix: 'api',
  maxRequests: 120,
  windowMs: 60_000,
})
