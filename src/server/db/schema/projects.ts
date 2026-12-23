import { sql } from 'drizzle-orm'
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { users } from './auth'
import { workspaces } from './workspaces'

export const projectStatusEnum = pgEnum('project_status', ['active', 'completed', 'archived'])

export type ProjectStatus = (typeof projectStatusEnum.enumValues)[number]

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    key: varchar('key', { length: 10 }).notNull(),
    name: text('name').notNull(),
    description: text('description'),
    status: projectStatusEnum('status').notNull().default('active'),
    taskCounter: integer('task_counter').notNull().default(0),
    createdBy: text('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('projects_workspace_key_active_idx')
      .on(table.workspaceId, table.key)
      .where(sql`${table.deletedAt} IS NULL`),
    index('projects_workspace_status_idx')
      .on(table.workspaceId, table.status)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
)
