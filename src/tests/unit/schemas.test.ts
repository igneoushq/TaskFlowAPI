import { createCommentSchema, updateCommentSchema } from '@/server/schemas/comments'
import { createLabelSchema } from '@/server/schemas/labels'
import { createProjectSchema, updateProjectSchema } from '@/server/schemas/projects'
import { createTaskSchema, listTasksQuerySchema, updateTaskSchema } from '@/server/schemas/tasks'
import { updateUserProfileSchema } from '@/server/schemas/users'
import {
  addMemberSchema,
  createWorkspaceSchema,
  updateWorkspaceSchema,
} from '@/server/schemas/workspaces'
import { describe, expect, it } from 'vitest'

describe('Zod validation schemas', () => {
  it('validates workspace creation and rejects unknown fields (mass-assignment protection)', () => {
    const valid = createWorkspaceSchema.parse({
      name: 'Engineering Core',
      slug: 'engineering-core',
      description: 'Main team workspace',
    })
    expect(valid.slug).toBe('engineering-core')

    expect(() =>
      createWorkspaceSchema.parse({
        name: 'Bad Slug',
        slug: 'UPPER_CASE',
      }),
    ).toThrow()

    expect(() =>
      createWorkspaceSchema.parse({
        name: 'Extra Field',
        slug: 'extra-field',
        ownerId: 'injected-user',
      }),
    ).toThrow()
  })

  it('requires at least one field on update schemas', () => {
    expect(() => updateWorkspaceSchema.parse({})).toThrow()
    expect(() => updateProjectSchema.parse({})).toThrow()
    expect(() => updateTaskSchema.parse({})).toThrow()
    expect(() => updateUserProfileSchema.parse({})).toThrow()
  })

  it('validates member addition requiring email or userId', () => {
    expect(() => addMemberSchema.parse({ role: 'member' })).toThrow()
    const byEmail = addMemberSchema.parse({ email: 'DEV@TaskFlow.dev', role: 'admin' })
    expect(byEmail.email).toBe('dev@taskflow.dev')
  })

  it('normalizes project key to uppercase and enforces format', () => {
    const project = createProjectSchema.parse({ name: 'TaskFlow API', key: 'tf1' })
    expect(project.key).toBe('TF1')
    expect(() => createProjectSchema.parse({ name: 'Invalid Key', key: '1TF' })).toThrow()
  })

  it('applies defaults on createTaskSchema and listTasksQuerySchema', () => {
    const task = createTaskSchema.parse({ title: 'Build Rsbuild pipeline' })
    expect(task.status).toBe('todo')
    expect(task.priority).toBe('medium')
    expect(task.position).toBe(0)

    const query = listTasksQuerySchema.parse({ page: '2', limit: '50', status: 'in_progress' })
    expect(query.page).toBe(2)
    expect(query.limit).toBe(50)
    expect(query.status).toBe('in_progress')

    expect(() => listTasksQuerySchema.parse({ limit: '500' })).toThrow()
  })

  it('validates label hex colors and comments', () => {
    expect(createLabelSchema.parse({ name: 'API' }).color).toBe('#D97757')
    expect(() => createLabelSchema.parse({ name: 'Bad', color: 'red' })).toThrow()
    expect(createCommentSchema.parse({ content: 'Looks good!' }).content).toBe('Looks good!')
    expect(() => updateCommentSchema.parse({ content: '   ' })).toThrow()
  })
})
