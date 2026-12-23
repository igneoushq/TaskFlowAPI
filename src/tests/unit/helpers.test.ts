import { ConflictError, ForbiddenError, RateLimitError, normalizeError } from '@/server/lib/errors'
import { buildPaginationMeta, getOffset, parseSortParam } from '@/server/lib/pagination'
import { created, fail, noContent, ok } from '@/server/lib/response'
import { checkRateLimit, resetRateLimiter } from '@/server/middleware/rate-limit'
import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'

describe('Error normalization, pagination, rate-limit, and response helpers', () => {
  beforeEach(() => {
    resetRateLimiter()
  })

  it('maps ZodError, SyntaxError, and Postgres codes to standard AppErrors', () => {
    const parsed = z.object({ name: z.string().min(3) }).safeParse({ name: 'a' })
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      const normalized = normalizeError(parsed.error)
      expect(normalized.statusCode).toBe(422)
      expect(normalized.code).toBe('VALIDATION_ERROR')
      expect(normalized.details?.[0]?.field).toBe('name')
    }

    expect(normalizeError(new SyntaxError('Unexpected token')).statusCode).toBe(400)
    expect(normalizeError({ code: '23505' }).statusCode).toBe(409)
    expect(normalizeError({ cause: { code: '23503' } }).statusCode).toBe(400)
    expect(normalizeError({ code: '22P02' }).statusCode).toBe(422)
    expect(normalizeError(new ConflictError('Duplicate slug')).statusCode).toBe(409)
    expect(normalizeError(new Error('Unexpected')).statusCode).toBe(500)
  })

  it('calculates pagination offsets, metadata, and safe sort allowlists', () => {
    expect(getOffset({ page: 1, limit: 20 })).toBe(0)
    expect(getOffset({ page: 3, limit: 25 })).toBe(50)

    const meta = buildPaginationMeta({ page: 2, limit: 20 }, 42)
    expect(meta).toEqual({
      page: 2,
      limit: 20,
      total: 42,
      totalPages: 3,
      hasNext: true,
      hasPrev: true,
    })

    const allowed = ['createdAt', 'name', 'priority'] as const
    expect(parseSortParam('-name', allowed, 'createdAt')).toEqual({
      field: 'name',
      direction: 'desc',
    })
    expect(parseSortParam('DROP TABLE tasks', allowed, 'createdAt')).toEqual({
      field: 'createdAt',
      direction: 'desc',
    })
  })

  it('produces standard JSON envelopes and security headers', async () => {
    const resOk = ok({ id: '1' }, 'req_123')
    expect(resOk.status).toBe(200)
    expect(resOk.headers.get('X-Request-Id')).toBe('req_123')
    expect(resOk.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(await resOk.json()).toEqual({
      data: { id: '1' },
      meta: { requestId: 'req_123' },
    })

    const resCreated = created({ id: '2' }, 'req_124', { location: '/api/v1/workspaces/2' })
    expect(resCreated.status).toBe(201)
    expect(resCreated.headers.get('Location')).toBe('/api/v1/workspaces/2')

    const resNoContent = noContent('req_125')
    expect(resNoContent.status).toBe(204)

    const resFail = fail(new ForbiddenError('Denied'), 'req_126')
    expect(resFail.status).toBe(403)
    expect(await resFail.json()).toEqual({
      error: {
        code: 'FORBIDDEN',
        message: 'Denied',
        requestId: 'req_126',
      },
    })

    const resRate = fail(new RateLimitError(45), 'req_127')
    expect(resRate.status).toBe(429)
    expect(resRate.headers.get('Retry-After')).toBe('45')
  })

  it('enforces sliding window rate limits per key', () => {
    const now = 1_000_000
    expect(checkRateLimit('ip:1', 2, 60_000, now).allowed).toBe(true)
    expect(checkRateLimit('ip:1', 2, 60_000, now + 100).allowed).toBe(true)
    const blocked = checkRateLimit('ip:1', 2, 60_000, now + 200)
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(checkRateLimit('ip:1', 2, 60_000, now + 61_000).allowed).toBe(true)
  })
})
