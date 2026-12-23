import { getEnv } from '@/server/lib/env'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const env = getEnv()

const connectionString = env.NODE_ENV === 'test' ? env.TEST_DATABASE_URL : env.DATABASE_URL

export const pgClient = postgres(connectionString, {
  max: env.NODE_ENV === 'test' ? 5 : 15,
  idle_timeout: 20,
  connect_timeout: 10,
})

export const db = drizzle(pgClient, { schema })

export type Database = typeof db

export async function checkDatabaseHealth(): Promise<{ ok: boolean; latencyMs: number }> {
  const start = performance.now()
  try {
    await db.execute(sql`SELECT 1`)
    return { ok: true, latencyMs: Math.round(performance.now() - start) }
  } catch {
    return { ok: false, latencyMs: Math.round(performance.now() - start) }
  }
}

export async function closeDatabase(): Promise<void> {
  await pgClient.end({ timeout: 5 })
}
