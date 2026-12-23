import { getAllowedOrigins, getEnv } from '@/server/lib/env'

export function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin')
  const allowedOrigins = getAllowedOrigins()
  const headers: Record<string, string> = {
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  }

  if (getEnv().NODE_ENV === 'production') {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
  }

  if (origin && allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Credentials'] = 'true'
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Request-Id, If-Match'
    headers['Access-Control-Expose-Headers'] =
      'X-Request-Id, X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After, Location, set-auth-token'
    headers['Access-Control-Max-Age'] = '86400'
  }

  return headers
}

export function createPreflightResponse(request: Request, requestId: string): Response {
  const headers = new Headers(buildCorsHeaders(request))
  headers.set('X-Request-Id', requestId)
  return new Response(null, { status: 204, headers })
}
