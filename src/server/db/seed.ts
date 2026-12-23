import 'dotenv/config'
import { auth } from '@/server/auth/auth'
import { closeDatabase, db } from '@/server/db'
import { users } from '@/server/db/schema'
import { commentService } from '@/server/services/comment.service'
import { labelService } from '@/server/services/label.service'
import { projectService } from '@/server/services/project.service'
import { taskService } from '@/server/services/task.service'
import { workspaceService } from '@/server/services/workspace.service'
import { eq } from 'drizzle-orm'

async function ensureUser(name: string, email: string, password: string) {
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (existing) return existing

  const result = await auth.api.signUpEmail({
    body: { name, email, password },
  })
  return result.user
}

async function seed() {
  console.log('Seeding TaskFlow database...')
  const owner = await ensureUser('Nadia Kusuma', 'nadia@taskflow.dev', 'TaskFlow123!')
  const member = await ensureUser('Budi Santoso', 'budi@taskflow.dev', 'TaskFlow123!')

  const existingWorkspaces = await workspaceService.list(owner.id, { page: 1, limit: 10 })
  if (existingWorkspaces.items.length > 0) {
    console.log('Seed data already present. Skipping.')
    return
  }

  const ws = await workspaceService.create(owner.id, {
    name: 'Engineering Core',
    slug: 'engineering-core',
    description: 'Core platform architecture, API services, and developer tooling.',
  })

  await workspaceService.addMember(ws.id, owner.id, {
    userId: member.id,
    role: 'member',
  })

  const [apiLabel, docsLabel, bugLabel] = await Promise.all([
    labelService.create(ws.id, owner.id, { name: 'REST API', color: '#3B6E9C' }),
    labelService.create(ws.id, owner.id, { name: 'Documentation', color: '#3D6B4F' }),
    labelService.create(ws.id, owner.id, { name: 'Priority Fix', color: '#B33A3A' }),
  ])

  const project = await projectService.create(ws.id, owner.id, {
    name: 'TaskFlow API v1',
    key: 'TF',
    description: 'API-First REST service built with TanStack Start, Rsbuild, and PostgreSQL.',
  })

  const t1 = await taskService.create(project.id, owner.id, {
    title: 'Configure TanStack Start Rsbuild server routes',
    description: 'Wire @tanstack/react-start/plugin/rsbuild with strict TypeScript and Zod.',
    status: 'done',
    priority: 'high',
    assigneeId: owner.id,
    position: 0,
    labelIds: [apiLabel.id],
  })

  const t2 = await taskService.create(project.id, owner.id, {
    title: 'Publish OpenAPI 3.1.0 specification & Scalar docs',
    description:
      'Expose /api/openapi.json and /api/docs styled with the Anthropic editorial theme.',
    status: 'in_progress',
    priority: 'urgent',
    assigneeId: member.id,
    position: 1,
    labelIds: [apiLabel.id, docsLabel.id],
  })

  await taskService.create(project.id, member.id, {
    title: 'Audit multi-tenant RBAC guards against IDOR vectors',
    description:
      'Ensure non-nested /tasks/:taskId and /projects/:projectId check workspace membership.',
    status: 'in_review',
    priority: 'high',
    assigneeId: owner.id,
    position: 2,
    labelIds: [bugLabel.id],
  })

  await commentService.create(t2.id, owner.id, {
    content: 'Pastikan seluruh skema Zod terhubung ke registry OpenAPI 3.1.0.',
  })

  console.log(
    `Seed complete! Workspace "${ws.name}", project ${project.key}, tasks ${t1.code}..TF-3 created.`,
  )
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exitCode = 1
  })
  .finally(async () => {
    await closeDatabase()
  })
