import { ZodError } from 'zod'

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'INVALID_JSON'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'

export interface FieldErrorDetail {
  field: string
  message: string
}

export class AppError extends Error {
  public readonly isAppError = true
  public readonly statusCode: number
  public readonly code: ErrorCode
  public readonly details?: FieldErrorDetail[]

  constructor(statusCode: number, code: ErrorCode, message: string, details?: FieldErrorDetail[]) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', details?: FieldErrorDetail[]) {
    super(400, 'BAD_REQUEST', message, details)
  }
}

export class InvalidJsonError extends AppError {
  constructor(message = 'Request body must be valid JSON') {
    super(400, 'INVALID_JSON', message)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, 'UNAUTHORIZED', message)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(403, 'FORBIDDEN', message)
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(404, 'NOT_FOUND', message)
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(409, 'CONFLICT', message)
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: FieldErrorDetail[]) {
    super(422, 'VALIDATION_ERROR', message, details)
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number

  constructor(retryAfterSeconds: number, message = 'Too many requests, please try again later') {
    super(429, 'RATE_LIMITED', message)
    this.retryAfterSeconds = retryAfterSeconds
  }
}

interface PostgresLikeError {
  code?: string
  constraint?: string
  detail?: string
  cause?: PostgresLikeError
}

function extractPgErrorCode(err: unknown): PostgresLikeError | null {
  if (!err || typeof err !== 'object') return null
  const pgErr = err as PostgresLikeError
  if (typeof pgErr.code === 'string') return pgErr
  if (pgErr.cause && typeof pgErr.cause === 'object') {
    return extractPgErrorCode(pgErr.cause)
  }
  return null
}

export function normalizeError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err
  }

  if (
    err &&
    typeof err === 'object' &&
    'isAppError' in err &&
    (err as { isAppError?: unknown }).isAppError === true &&
    typeof (err as { statusCode?: unknown }).statusCode === 'number' &&
    typeof (err as { code?: unknown }).code === 'string'
  ) {
    const appLike = err as AppError
    return new AppError(appLike.statusCode, appLike.code, appLike.message, appLike.details)
  }

  if (err instanceof ZodError) {
    const details: FieldErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : '_root',
      message: issue.message,
    }))
    return new ValidationError('Input tidak valid', details)
  }

  if (err instanceof SyntaxError) {
    return new InvalidJsonError()
  }

  const pgErr = extractPgErrorCode(err)
  if (pgErr?.code === '23505') {
    return new ConflictError('A resource with the same unique identifier already exists')
  }
  if (pgErr?.code === '23503') {
    return new BadRequestError('Referenced resource does not exist')
  }
  if (pgErr?.code === '22P02') {
    return new ValidationError('Invalid parameter format')
  }

  return new AppError(500, 'INTERNAL_ERROR', 'Internal server error')
}
