import { type AppError, InvalidJsonError, RateLimitError, normalizeError } from './errors'
import { logger } from './logger'
import type { PaginationMeta } from './pagination'

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
}

function buildHeaders(requestId: string, extra?: HeadersInit): Headers {
  const headers = new Headers(SECURITY_HEADERS)
  headers.set('X-Request-Id', requestId)
  if (extra) {
    const incoming = new Headers(extra)
    incoming.forEach((value, key) => {
      headers.set(key, value)
    })
  }
  return headers
}

export function ok<T>(
  data: T,
  requestId: string,
  options?: { pagination?: PaginationMeta; headers?: HeadersInit; status?: number },
): Response {
  const headers = buildHeaders(requestId, options?.headers)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  const meta: { requestId: string; pagination?: PaginationMeta } = { requestId }
  if (options?.pagination) {
    meta.pagination = options.pagination
  }
  return new Response(JSON.stringify({ data, meta }), {
    status: options?.status ?? 200,
    headers,
  })
}

export function created<T>(
  data: T,
  requestId: string,
  options?: { location?: string; headers?: HeadersInit },
): Response {
  const headers = buildHeaders(requestId, options?.headers)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  if (options?.location) {
    headers.set('Location', options.location)
  }
  return new Response(JSON.stringify({ data, meta: { requestId } }), {
    status: 201,
    headers,
  })
}

export function noContent(requestId: string, extraHeaders?: HeadersInit): Response {
  const headers = buildHeaders(requestId, extraHeaders)
  return new Response(null, {
    status: 204,
    headers,
  })
}

export function fail(err: unknown, requestId: string, extraHeaders?: HeadersInit): Response {
  const appErr: AppError = normalizeError(err)
  if (appErr.statusCode >= 500) {
    logger.error({ err, requestId, code: appErr.code }, 'Unhandled API error')
  }

  const headers = buildHeaders(requestId, extraHeaders)
  headers.set('Content-Type', 'application/json; charset=utf-8')

  if (appErr instanceof RateLimitError) {
    headers.set('Retry-After', String(appErr.retryAfterSeconds))
  }

  const payload = {
    error: {
      code: appErr.code,
      message: appErr.message,
      ...(appErr.details && appErr.details.length > 0 ? { details: appErr.details } : {}),
      requestId,
    },
  }

  return new Response(JSON.stringify(payload), {
    status: appErr.statusCode,
    headers,
  })
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  const text = await request.text()
  if (!text.trim()) {
    throw new InvalidJsonError('Request body cannot be empty')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new InvalidJsonError()
  }
}

export function parseQueryParams(request: Request): Record<string, string> {
  const url = new URL(request.url)
  const result: Record<string, string> = {}
  url.searchParams.forEach((value, key) => {
    result[key] = value
  })
  return result
}
