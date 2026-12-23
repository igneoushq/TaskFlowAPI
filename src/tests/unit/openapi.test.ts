import { generateOpenApiDocument } from '@/server/openapi/registry'
import { describe, expect, it } from 'vitest'

describe('OpenAPI 3.1.0 specification contract', () => {
  it('generates valid OpenAPI 3.1.0 document containing all PRD routes and bearerAuth', () => {
    const doc = generateOpenApiDocument()

    expect(doc.openapi).toBe('3.1.0')
    expect(doc.info.title).toBe('TaskFlow REST API')
    expect(doc.components?.securitySchemes?.bearerAuth).toBeDefined()

    const paths = Object.keys(doc.paths ?? {})
    const requiredPaths = [
      '/api/health',
      '/api/auth/sign-up/email',
      '/api/auth/sign-in/email',
      '/api/auth/sign-out',
      '/api/auth/get-session',
      '/api/auth/token',
      '/api/v1/users/me',
      '/api/v1/workspaces',
      '/api/v1/workspaces/{workspaceId}',
      '/api/v1/workspaces/{workspaceId}/members',
      '/api/v1/workspaces/{workspaceId}/members/{memberId}',
      '/api/v1/workspaces/{workspaceId}/projects',
      '/api/v1/workspaces/{workspaceId}/labels',
      '/api/v1/workspaces/{workspaceId}/activities',
      '/api/v1/projects/{projectId}',
      '/api/v1/projects/{projectId}/tasks',
      '/api/v1/tasks/{taskId}',
      '/api/v1/tasks/{taskId}/labels/{labelId}',
      '/api/v1/tasks/{taskId}/comments',
      '/api/v1/labels/{labelId}',
      '/api/v1/comments/{commentId}',
    ]

    for (const required of requiredPaths) {
      expect(paths).toContain(required)
    }
  })
})
