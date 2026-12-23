import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1).default('postgres://postgres:postgres@localhost:5432/taskflow'),
  TEST_DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://postgres:postgres@localhost:5432/taskflow_test'),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters long')
    .default('taskflow-dev-secret-key-0194f1a2-7c4e-7b80-9a11-3d2e8a1b4f90'),
  BETTER_AUTH_URL: z.string().url().default('http://localhost:3000'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:3000,http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
})

export type Env = z.infer<typeof envSchema>

let cachedEnv: Env | null = null

function resolveDefaultAuthUrl(): string {
  const vercelHost =
    process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
  return vercelHost ? `https://${vercelHost}` : 'http://localhost:3000'
}

export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv
  }
  const rawEnv = {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL || process.env.POSTGRES_URL,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || resolveDefaultAuthUrl(),
  }
  const parsed = envSchema.safeParse(rawEnv)
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    throw new Error(`Invalid environment configuration: ${formatted}`)
  }
  cachedEnv = parsed.data
  return cachedEnv
}

export function getAllowedOrigins(): string[] {
  const env = getEnv()
  const origins = new Set(
    env.CORS_ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )

  try {
    origins.add(new URL(env.BETTER_AUTH_URL).origin)
  } catch {
    // Ignore malformed fallback URL
  }

  for (const host of [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (host) {
      origins.add(`https://${host}`)
    }
  }

  return Array.from(origins)
}
