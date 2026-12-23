import { auth } from '@/server/auth/auth'
import { UnauthorizedError } from '@/server/lib/errors'
import { createMiddleware } from '@tanstack/react-start'

export const authMiddleware = createMiddleware().server(async ({ next, request }) => {
  const hasAuthHeader = Boolean(request.headers.get('authorization')?.trim())
  const hasCookieHeader = Boolean(request.headers.get('cookie')?.trim())

  if (!hasAuthHeader && !hasCookieHeader) {
    throw new UnauthorizedError('Valid session or Bearer token is required')
  }

  const session = await auth.api.getSession({
    headers: request.headers,
  })

  if (!session?.user) {
    throw new UnauthorizedError('Valid session or Bearer token is required')
  }

  return next({
    context: {
      user: session.user,
      session: session.session,
    },
  })
})
