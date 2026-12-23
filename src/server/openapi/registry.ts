import { getEnv } from '@/server/lib/env'
import {
  commentIdParamSchema,
  commentSchema,
  createCommentSchema,
  listCommentsQuerySchema,
  updateCommentSchema,
} from '@/server/schemas/comments'
import {
  createDataResponseSchema,
  createPaginatedResponseSchema,
  errorResponseSchema,
} from '@/server/schemas/common'
import {
  createLabelSchema,
  labelIdParamSchema,
  taskLabelParamsSchema,
  updateLabelSchema,
} from '@/server/schemas/labels'
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
  projectSchema,
  updateProjectSchema,
} from '@/server/schemas/projects'
import {
  createTaskSchema,
  labelSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  taskSchema,
  updateTaskSchema,
} from '@/server/schemas/tasks'
import { updateUserProfileSchema, userProfileSchema } from '@/server/schemas/users'
import {
  activityLogSchema,
  addMemberSchema,
  createWorkspaceSchema,
  listActivitiesQuerySchema,
  listMembersQuerySchema,
  listWorkspacesQuerySchema,
  memberIdParamSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
  workspaceIdParamSchema,
  workspaceMemberSchema,
  workspaceSchema,
} from '@/server/schemas/workspaces'
import { z } from '@/server/schemas/zod-openapi'
import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi'

const errorResponses = {
  400: {
    description: 'Bad Request / Invalid JSON',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
  401: {
    description: 'Unauthorized',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
  403: {
    description: 'Forbidden (RBAC / Workspace Isolation)',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
  404: {
    description: 'Not Found',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
  409: {
    description: 'Conflict',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
  422: {
    description: 'Validation Error',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
  429: {
    description: 'Rate Limited',
    content: { 'application/json': { schema: errorResponseSchema } },
  },
}

const healthSchema = z
  .object({
    status: z.enum(['ok', 'degraded']),
    uptimeSeconds: z.number(),
    timestamp: z.string().datetime(),
    database: z.object({
      ok: z.boolean(),
      latencyMs: z.number(),
    }),
  })
  .openapi('HealthStatus')

const authSignUpSchema = z
  .object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8),
  })
  .openapi('SignUpInput')

const authSignInSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8),
  })
  .openapi('SignInInput')

export function generateOpenApiDocument() {
  const registry = new OpenAPIRegistry()

  const bearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT / Session Token',
    description:
      'Use the token returned in the `set-auth-token` header after `/api/auth/sign-in/email` or `/api/auth/token`.',
  })

  const security = [{ [bearerAuth.name]: [] }]

  // System
  registry.registerPath({
    method: 'get',
    path: '/api/health',
    tags: ['System'],
    summary: 'Health & readiness check',
    description: 'Checks application liveness and PostgreSQL connectivity.',
    responses: {
      200: {
        description: 'Service is healthy',
        content: { 'application/json': { schema: createDataResponseSchema(healthSchema) } },
      },
      503: {
        description: 'Database unavailable',
        content: { 'application/json': { schema: createDataResponseSchema(healthSchema) } },
      },
    },
  })

  // Auth (Better Auth endpoints)
  registry.registerPath({
    method: 'post',
    path: '/api/auth/sign-up/email',
    tags: ['Auth'],
    summary: 'Register a new user account',
    request: {
      body: { content: { 'application/json': { schema: authSignUpSchema } } },
    },
    responses: {
      200: { description: 'Account registered and session created' },
      422: errorResponses[422],
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/auth/sign-in/email',
    tags: ['Auth'],
    summary: 'Sign in with email and password',
    description: 'Returns session cookie and `set-auth-token` header for Bearer token clients.',
    request: {
      body: { content: { 'application/json': { schema: authSignInSchema } } },
    },
    responses: {
      200: { description: 'Authenticated successfully' },
      401: errorResponses[401],
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/auth/sign-out',
    tags: ['Auth'],
    summary: 'Sign out and revoke session',
    security,
    responses: { 200: { description: 'Signed out' } },
  })

  registry.registerPath({
    method: 'get',
    path: '/api/auth/get-session',
    tags: ['Auth'],
    summary: 'Retrieve current Better Auth session',
    security,
    responses: { 200: { description: 'Current session & user' } },
  })

  registry.registerPath({
    method: 'get',
    path: '/api/auth/token',
    tags: ['Auth'],
    summary: 'Issue a signed JWT for stateless API consumers',
    security,
    responses: { 200: { description: 'Signed JWT token payload' } },
  })

  // Users
  registry.registerPath({
    method: 'get',
    path: '/api/v1/users/me',
    tags: ['Users'],
    summary: 'Get authenticated user profile',
    security,
    responses: {
      200: {
        description: 'Current user profile',
        content: { 'application/json': { schema: createDataResponseSchema(userProfileSchema) } },
      },
      401: errorResponses[401],
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/users/me',
    tags: ['Users'],
    summary: 'Update authenticated user profile',
    security,
    request: {
      body: { content: { 'application/json': { schema: updateUserProfileSchema } } },
    },
    responses: {
      200: {
        description: 'Updated user profile',
        content: { 'application/json': { schema: createDataResponseSchema(userProfileSchema) } },
      },
      401: errorResponses[401],
      422: errorResponses[422],
    },
  })

  // Workspaces
  registry.registerPath({
    method: 'get',
    path: '/api/v1/workspaces',
    tags: ['Workspaces'],
    summary: 'List workspaces for the authenticated user',
    security,
    request: { query: listWorkspacesQuerySchema },
    responses: {
      200: {
        description: 'Paginated list of workspaces',
        content: { 'application/json': { schema: createPaginatedResponseSchema(workspaceSchema) } },
      },
      401: errorResponses[401],
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/workspaces',
    tags: ['Workspaces'],
    summary: 'Create a new workspace',
    security,
    request: {
      body: { content: { 'application/json': { schema: createWorkspaceSchema } } },
    },
    responses: {
      201: {
        description: 'Workspace created (creator assigned owner role)',
        content: { 'application/json': { schema: createDataResponseSchema(workspaceSchema) } },
      },
      401: errorResponses[401],
      409: errorResponses[409],
      422: errorResponses[422],
    },
  })

  registry.registerPath({
    method: 'get',
    path: '/api/v1/workspaces/{workspaceId}',
    tags: ['Workspaces'],
    summary: 'Get workspace details',
    security,
    request: { params: workspaceIdParamSchema },
    responses: {
      200: {
        description: 'Workspace details',
        content: { 'application/json': { schema: createDataResponseSchema(workspaceSchema) } },
      },
      403: errorResponses[403],
      404: errorResponses[404],
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/workspaces/{workspaceId}',
    tags: ['Workspaces'],
    summary: 'Update workspace (admin/owner)',
    security,
    request: {
      params: workspaceIdParamSchema,
      body: { content: { 'application/json': { schema: updateWorkspaceSchema } } },
    },
    responses: {
      200: {
        description: 'Workspace updated',
        content: { 'application/json': { schema: createDataResponseSchema(workspaceSchema) } },
      },
      403: errorResponses[403],
      404: errorResponses[404],
      409: errorResponses[409],
      422: errorResponses[422],
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/workspaces/{workspaceId}',
    tags: ['Workspaces'],
    summary: 'Soft-delete workspace (owner only)',
    security,
    request: { params: workspaceIdParamSchema },
    responses: {
      204: { description: 'Workspace soft-deleted' },
      403: errorResponses[403],
      404: errorResponses[404],
    },
  })

  // Workspace Members
  registry.registerPath({
    method: 'get',
    path: '/api/v1/workspaces/{workspaceId}/members',
    tags: ['Workspace Members'],
    summary: 'List members in a workspace',
    security,
    request: { params: workspaceIdParamSchema, query: listMembersQuerySchema },
    responses: {
      200: {
        description: 'Paginated workspace members',
        content: {
          'application/json': { schema: createPaginatedResponseSchema(workspaceMemberSchema) },
        },
      },
      403: errorResponses[403],
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/workspaces/{workspaceId}/members',
    tags: ['Workspace Members'],
    summary: 'Add a member to a workspace (admin/owner)',
    security,
    request: {
      params: workspaceIdParamSchema,
      body: { content: { 'application/json': { schema: addMemberSchema } } },
    },
    responses: {
      201: {
        description: 'Member added',
        content: {
          'application/json': { schema: createDataResponseSchema(workspaceMemberSchema) },
        },
      },
      403: errorResponses[403],
      404: errorResponses[404],
      409: errorResponses[409],
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/workspaces/{workspaceId}/members/{memberId}',
    tags: ['Workspace Members'],
    summary: 'Update member role (admin/owner, protects last owner)',
    security,
    request: {
      params: memberIdParamSchema,
      body: { content: { 'application/json': { schema: updateMemberRoleSchema } } },
    },
    responses: {
      200: {
        description: 'Member role updated',
        content: {
          'application/json': { schema: createDataResponseSchema(workspaceMemberSchema) },
        },
      },
      403: errorResponses[403],
      404: errorResponses[404],
      409: errorResponses[409],
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/workspaces/{workspaceId}/members/{memberId}',
    tags: ['Workspace Members'],
    summary: 'Remove a member or leave workspace',
    security,
    request: { params: memberIdParamSchema },
    responses: {
      204: { description: 'Member removed' },
      403: errorResponses[403],
      404: errorResponses[404],
      409: errorResponses[409],
    },
  })

  // Projects
  registry.registerPath({
    method: 'get',
    path: '/api/v1/workspaces/{workspaceId}/projects',
    tags: ['Projects'],
    summary: 'List projects inside a workspace',
    security,
    request: { params: workspaceIdParamSchema, query: listProjectsQuerySchema },
    responses: {
      200: {
        description: 'Paginated projects',
        content: { 'application/json': { schema: createPaginatedResponseSchema(projectSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/workspaces/{workspaceId}/projects',
    tags: ['Projects'],
    summary: 'Create a project in a workspace (member+)',
    security,
    request: {
      params: workspaceIdParamSchema,
      body: { content: { 'application/json': { schema: createProjectSchema } } },
    },
    responses: {
      201: {
        description: 'Project created',
        content: { 'application/json': { schema: createDataResponseSchema(projectSchema) } },
      },
      409: errorResponses[409],
    },
  })

  registry.registerPath({
    method: 'get',
    path: '/api/v1/projects/{projectId}',
    tags: ['Projects'],
    summary: 'Get project details and task status counts',
    security,
    request: { params: projectIdParamSchema },
    responses: {
      200: {
        description: 'Project details',
        content: { 'application/json': { schema: createDataResponseSchema(projectSchema) } },
      },
      403: errorResponses[403],
      404: errorResponses[404],
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/projects/{projectId}',
    tags: ['Projects'],
    summary: 'Update project (admin/owner)',
    security,
    request: {
      params: projectIdParamSchema,
      body: { content: { 'application/json': { schema: updateProjectSchema } } },
    },
    responses: {
      200: {
        description: 'Project updated',
        content: { 'application/json': { schema: createDataResponseSchema(projectSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/projects/{projectId}',
    tags: ['Projects'],
    summary: 'Soft-delete project (admin/owner)',
    security,
    request: { params: projectIdParamSchema },
    responses: { 204: { description: 'Project soft-deleted' } },
  })

  // Tasks
  registry.registerPath({
    method: 'get',
    path: '/api/v1/projects/{projectId}/tasks',
    tags: ['Tasks'],
    summary: 'List tasks in a project with filtering, sorting, and pagination',
    security,
    request: { params: projectIdParamSchema, query: listTasksQuerySchema },
    responses: {
      200: {
        description: 'Paginated tasks',
        content: { 'application/json': { schema: createPaginatedResponseSchema(taskSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/projects/{projectId}/tasks',
    tags: ['Tasks'],
    summary: 'Create a task with atomic taskNumber increment (member+)',
    security,
    request: {
      params: projectIdParamSchema,
      body: { content: { 'application/json': { schema: createTaskSchema } } },
    },
    responses: {
      201: {
        description: 'Task created',
        content: { 'application/json': { schema: createDataResponseSchema(taskSchema) } },
      },
      400: errorResponses[400],
      422: errorResponses[422],
    },
  })

  registry.registerPath({
    method: 'get',
    path: '/api/v1/tasks/{taskId}',
    tags: ['Tasks'],
    summary: 'Get full task detail (labels, assignee, reporter, comment count)',
    security,
    request: { params: taskIdParamSchema },
    responses: {
      200: {
        description: 'Task details',
        content: { 'application/json': { schema: createDataResponseSchema(taskSchema) } },
      },
      403: errorResponses[403],
      404: errorResponses[404],
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/tasks/{taskId}',
    tags: ['Tasks'],
    summary: 'Update task fields, Kanban status/position, or assignee (member+)',
    security,
    request: {
      params: taskIdParamSchema,
      body: { content: { 'application/json': { schema: updateTaskSchema } } },
    },
    responses: {
      200: {
        description: 'Task updated',
        content: { 'application/json': { schema: createDataResponseSchema(taskSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/tasks/{taskId}',
    tags: ['Tasks'],
    summary: 'Soft-delete task (admin/owner or task reporter)',
    security,
    request: { params: taskIdParamSchema },
    responses: { 204: { description: 'Task soft-deleted' } },
  })

  // Labels
  registry.registerPath({
    method: 'get',
    path: '/api/v1/workspaces/{workspaceId}/labels',
    tags: ['Labels'],
    summary: 'List workspace labels',
    security,
    request: { params: workspaceIdParamSchema },
    responses: {
      200: {
        description: 'Workspace labels',
        content: { 'application/json': { schema: createDataResponseSchema(z.array(labelSchema)) } },
      },
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/workspaces/{workspaceId}/labels',
    tags: ['Labels'],
    summary: 'Create a workspace label (member+)',
    security,
    request: {
      params: workspaceIdParamSchema,
      body: { content: { 'application/json': { schema: createLabelSchema } } },
    },
    responses: {
      201: {
        description: 'Label created',
        content: { 'application/json': { schema: createDataResponseSchema(labelSchema) } },
      },
      409: errorResponses[409],
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/labels/{labelId}',
    tags: ['Labels'],
    summary: 'Update a label (admin/owner)',
    security,
    request: {
      params: labelIdParamSchema,
      body: { content: { 'application/json': { schema: updateLabelSchema } } },
    },
    responses: {
      200: {
        description: 'Label updated',
        content: { 'application/json': { schema: createDataResponseSchema(labelSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/labels/{labelId}',
    tags: ['Labels'],
    summary: 'Delete a label (admin/owner)',
    security,
    request: { params: labelIdParamSchema },
    responses: { 204: { description: 'Label deleted' } },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/tasks/{taskId}/labels/{labelId}',
    tags: ['Labels'],
    summary: 'Attach a label to a task (idempotent)',
    security,
    request: { params: taskLabelParamsSchema },
    responses: {
      200: { description: 'Label already attached' },
      201: { description: 'Label attached to task' },
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/tasks/{taskId}/labels/{labelId}',
    tags: ['Labels'],
    summary: 'Detach a label from a task',
    security,
    request: { params: taskLabelParamsSchema },
    responses: { 204: { description: 'Label detached' } },
  })

  // Comments
  registry.registerPath({
    method: 'get',
    path: '/api/v1/tasks/{taskId}/comments',
    tags: ['Comments'],
    summary: 'List comments on a task',
    security,
    request: { params: taskIdParamSchema, query: listCommentsQuerySchema },
    responses: {
      200: {
        description: 'Paginated comments',
        content: { 'application/json': { schema: createPaginatedResponseSchema(commentSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'post',
    path: '/api/v1/tasks/{taskId}/comments',
    tags: ['Comments'],
    summary: 'Add a comment to a task (member+)',
    security,
    request: {
      params: taskIdParamSchema,
      body: { content: { 'application/json': { schema: createCommentSchema } } },
    },
    responses: {
      201: {
        description: 'Comment created',
        content: { 'application/json': { schema: createDataResponseSchema(commentSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/comments/{commentId}',
    tags: ['Comments'],
    summary: 'Edit own comment (author only)',
    security,
    request: {
      params: commentIdParamSchema,
      body: { content: { 'application/json': { schema: updateCommentSchema } } },
    },
    responses: {
      200: {
        description: 'Comment updated',
        content: { 'application/json': { schema: createDataResponseSchema(commentSchema) } },
      },
    },
  })

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/comments/{commentId}',
    tags: ['Comments'],
    summary: 'Soft-delete comment (author or admin/owner)',
    security,
    request: { params: commentIdParamSchema },
    responses: { 204: { description: 'Comment deleted' } },
  })

  // Activity Logs
  registry.registerPath({
    method: 'get',
    path: '/api/v1/workspaces/{workspaceId}/activities',
    tags: ['Activities'],
    summary: 'List workspace audit trail activities',
    security,
    request: { params: workspaceIdParamSchema, query: listActivitiesQuerySchema },
    responses: {
      200: {
        description: 'Paginated activity logs',
        content: {
          'application/json': { schema: createPaginatedResponseSchema(activityLogSchema) },
        },
      },
    },
  })

  const generator = new OpenApiGeneratorV31(registry.definitions)

  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'TaskFlow REST API',
      version: '1.0.0',
      description:
        'Multi-tenant Task & Project Management REST API built with TanStack Start Server Routes, Rsbuild (Rspack), Drizzle ORM, PostgreSQL, Zod, and Better Auth.',
    },
    servers: [
      {
        url: getEnv().BETTER_AUTH_URL,
        description: 'Active Environment Server',
      },
    ],
  })
}
