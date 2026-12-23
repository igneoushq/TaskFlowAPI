import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

export const Route = createFileRoute('/')({
  component: DeveloperPortalPage,
})

interface HealthState {
  status: 'loading' | 'ok' | 'degraded'
  latencyMs?: number
}

const ENDPOINTS: {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  path: string
  role: string
  summary: string
}[] = [
  {
    method: 'GET',
    path: '/api/health',
    role: 'public',
    summary: 'Liveness & PostgreSQL readiness check',
  },
  {
    method: 'GET',
    path: '/api/openapi.json',
    role: 'public',
    summary: 'Generated OpenAPI 3.1.0 specification',
  },
  { method: 'GET', path: '/api/docs', role: 'public', summary: 'Interactive Scalar API Reference' },
  {
    method: 'POST',
    path: '/api/auth/sign-up/email',
    role: 'public',
    summary: 'Register account via Better Auth',
  },
  {
    method: 'POST',
    path: '/api/auth/sign-in/email',
    role: 'public',
    summary: 'Sign in (Cookie + Bearer token)',
  },
  {
    method: 'GET',
    path: '/api/auth/token',
    role: 'auth',
    summary: 'Issue signed JWT for stateless clients',
  },
  {
    method: 'GET',
    path: '/api/v1/users/me',
    role: 'auth',
    summary: 'Get authenticated profile & workspace count',
  },
  {
    method: 'GET',
    path: '/api/v1/workspaces',
    role: 'auth',
    summary: 'List active workspaces with pagination & search',
  },
  {
    method: 'POST',
    path: '/api/v1/workspaces',
    role: 'auth',
    summary: 'Create workspace and assign creator as owner',
  },
  {
    method: 'PATCH',
    path: '/api/v1/workspaces/:workspaceId',
    role: 'admin',
    summary: 'Update workspace metadata or slug',
  },
  {
    method: 'DELETE',
    path: '/api/v1/workspaces/:workspaceId',
    role: 'owner',
    summary: 'Soft-delete workspace',
  },
  {
    method: 'POST',
    path: '/api/v1/workspaces/:workspaceId/members',
    role: 'admin',
    summary: 'Add registered user with RBAC role',
  },
  {
    method: 'PATCH',
    path: '/api/v1/workspaces/:workspaceId/members/:memberId',
    role: 'admin',
    summary: 'Update role (protects last owner)',
  },
  {
    method: 'POST',
    path: '/api/v1/workspaces/:workspaceId/projects',
    role: 'member',
    summary: 'Create project with unique key per workspace',
  },
  {
    method: 'GET',
    path: '/api/v1/projects/:projectId',
    role: 'viewer',
    summary: 'Project detail & task counts by status',
  },
  {
    method: 'GET',
    path: '/api/v1/projects/:projectId/tasks',
    role: 'viewer',
    summary: 'Filter, sort, search & paginate tasks',
  },
  {
    method: 'POST',
    path: '/api/v1/projects/:projectId/tasks',
    role: 'member',
    summary: 'Create task with atomic taskNumber',
  },
  {
    method: 'PATCH',
    path: '/api/v1/tasks/:taskId',
    role: 'member',
    summary: 'Update task status, priority, position, or assignee',
  },
  {
    method: 'DELETE',
    path: '/api/v1/tasks/:taskId',
    role: 'admin / reporter',
    summary: 'Soft-delete task & log audit trail',
  },
  {
    method: 'POST',
    path: '/api/v1/tasks/:taskId/labels/:labelId',
    role: 'member',
    summary: 'Attach workspace label to task (idempotent)',
  },
  {
    method: 'POST',
    path: '/api/v1/tasks/:taskId/comments',
    role: 'member',
    summary: 'Post task comment',
  },
  {
    method: 'GET',
    path: '/api/v1/workspaces/:workspaceId/activities',
    role: 'viewer',
    summary: 'Paginated workspace audit log',
  },
]

const QUICKSTART_SNIPPETS: Record<'curl' | 'ts' | 'json', string> = {
  curl: `# 1. Sign in and capture Bearer token
curl -i -X POST http://localhost:3000/api/auth/sign-in/email \\
  -H "Content-Type: application/json" \\
  -d '{"email":"nadia@taskflow.dev","password":"TaskFlow123!"}'

# 2. Create a workspace with Bearer authentication
curl -X POST http://localhost:3000/api/v1/workspaces \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Engineering Core","slug":"engineering-core"}'`,
  ts: `const res = await fetch('/api/v1/projects/' + projectId + '/tasks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: \`Bearer \${token}\`,
  },
  body: JSON.stringify({
    title: 'Ship OpenAPI 3.1 contract verification',
    priority: 'high',
    status: 'in_progress',
  }),
})
const { data, meta } = await res.json()`,
  json: `{
  "data": {
    "id": "0194f1a2-7c4e-7b80-9a11-3d2e8a1b4f90",
    "code": "TF-1",
    "title": "Ship OpenAPI 3.1 contract verification",
    "status": "in_progress",
    "priority": "high",
    "position": 0
  },
  "meta": {
    "requestId": "req_8c91f2a4b01e4d37"
  }
}`,
}

function DeveloperPortalPage() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [tab, setTab] = useState<'curl' | 'ts' | 'json'>('curl')
  const [copied, setCopied] = useState(false)
  const [health, setHealth] = useState<HealthState>({ status: 'loading' })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    let active = true
    fetch('/api/health')
      .then((res) => res.json())
      .then((payload) => {
        if (!active) return
        setHealth({
          status: payload?.data?.status === 'ok' ? 'ok' : 'degraded',
          latencyMs: payload?.data?.database?.latencyMs,
        })
      })
      .catch(() => {
        if (active) setHealth({ status: 'degraded' })
      })
    return () => {
      active = false
    }
  }, [])

  function handleCopy() {
    navigator.clipboard?.writeText(QUICKSTART_SNIPPETS[tab])
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="tf-shell">
      <header className="tf-header">
        <div className="tf-container tf-header-inner">
          <a href="/" className="tf-brand">
            <span className="tf-brand-mark" aria-hidden="true">
              T
            </span>
            <span>TaskFlow API</span>
          </a>

          <nav className="tf-nav" aria-label="Primary">
            <a href="#architecture">Architecture</a>
            <a href="#quickstart">Quickstart</a>
            <a href="#endpoints">Endpoints</a>
            <a href="#rbac">RBAC</a>
          </nav>

          <div className="tf-header-actions">
            <button
              type="button"
              className="tf-btn tf-btn-surface tf-btn-sm"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <a href="/api/docs" className="tf-btn tf-btn-primary tf-btn-pill tf-btn-sm">
              API Reference
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="tf-hero">
          <div className="tf-container tf-hero-grid">
            <div>
              <div className="tf-overline">
                <span
                  className={health.status === 'degraded' ? 'tf-dot tf-dot-degraded' : 'tf-dot'}
                />
                <span>
                  {health.status === 'loading'
                    ? 'Checking API Health'
                    : health.status === 'ok'
                      ? `System Operational · DB ${health.latencyMs ?? 0}ms`
                      : 'API Online · Database Offline'}
                </span>
              </div>

              <h1 className="tf-display-xl">
                Thoughtful REST infrastructure for multi-tenant teams.
              </h1>

              <p className="tf-lead">
                TaskFlow API pairs TanStack Start Server Routes with Rsbuild, PostgreSQL, Drizzle
                ORM, Zod, and Better Auth—delivering strict multi-workspace isolation, atomic task
                numbering, and a single-source-of-truth OpenAPI 3.1 contract.
              </p>

              <div className="tf-hero-cta">
                <a href="/api/docs" className="tf-btn tf-btn-primary tf-btn-pill">
                  Open Interactive Docs
                </a>
                <a href="/api/openapi.json" className="tf-btn tf-btn-secondary tf-btn-pill">
                  Download OpenAPI 3.1 JSON
                </a>
              </div>
            </div>

            <aside className="tf-oat-panel">
              <div className="tf-overline" style={{ marginBottom: 12 }}>
                Specification Snapshot
              </div>
              <p className="tf-card-body" style={{ color: 'var(--text-primary)' }}>
                Built with an API-first contract: every parameter, query filter, and JSON body is
                validated at runtime with Zod and published verbatim to Scalar.
              </p>

              <div className="tf-metric-list">
                <div>
                  <div className="tf-metric-label">API Version</div>
                  <div className="tf-metric-value">v1.0</div>
                </div>
                <div>
                  <div className="tf-metric-label">OpenAPI Spec</div>
                  <div className="tf-metric-value">3.1.0</div>
                </div>
                <div>
                  <div className="tf-metric-label">Build Engine</div>
                  <div className="tf-metric-value">Rsbuild</div>
                </div>
                <div>
                  <div className="tf-metric-label">RBAC Roles</div>
                  <div className="tf-metric-value">4 Tiers</div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section id="architecture" className="tf-section">
          <div className="tf-container">
            <div className="tf-section-header">
              <h2 className="tf-h2">Engineered for precision, speed, and zero schema drift.</h2>
              <p className="tf-section-desc">
                Every request flows through structured Request-ID tracing, strict CORS allowlists,
                rate limiting, Better Auth Bearer/Session verification, and transactional Drizzle
                queries.
              </p>
            </div>

            <div className="tf-bento-grid">
              <article className="tf-surface-card">
                <h3 className="tf-card-title">TanStack Start + Rsbuild</h3>
                <p className="tf-card-body">
                  File-based Server Routes powered by Rspack and Web Standard Request/Response
                  handlers with strict TypeScript checking and deterministic pnpm installs.
                </p>
              </article>

              <article className="tf-surface-card">
                <h3 className="tf-card-title">PostgreSQL + Drizzle ORM</h3>
                <p className="tf-card-body">
                  Partial unique indexes for soft-deleted workspaces and projects, atomic task
                  counters inside SQL transactions, and append-only audit logs.
                </p>
              </article>

              <article className="tf-surface-card">
                <h3 className="tf-card-title">Multi-Tenant RBAC & Anti-IDOR</h3>
                <p className="tf-card-body">
                  Every direct resource route resolves its parent workspace and validates membership
                  plus role hierarchy before returning or mutating a single row.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="quickstart" className="tf-section">
          <div className="tf-container">
            <div className="tf-section-header">
              <h2 className="tf-h2">Authenticate once, query everywhere.</h2>
              <p className="tf-section-desc">
                Better Auth issues both HTTP-only session cookies and Bearer tokens via{' '}
                <code className="tf-mono-inline">set-auth-token</code> so web apps, mobile clients,
                and cURL scripts share a single authentication plane.
              </p>
            </div>

            <div className="tf-code-card">
              <div className="tf-code-header">
                <div className="tf-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    className="tf-tab"
                    data-active={tab === 'curl'}
                    onClick={() => setTab('curl')}
                  >
                    cURL
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className="tf-tab"
                    data-active={tab === 'ts'}
                    onClick={() => setTab('ts')}
                  >
                    TypeScript
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className="tf-tab"
                    data-active={tab === 'json'}
                    onClick={() => setTab('json')}
                  >
                    Envelope JSON
                  </button>
                </div>

                <button
                  type="button"
                  className="tf-btn tf-btn-surface tf-btn-sm"
                  onClick={handleCopy}
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="tf-code-pre">
                <code>{QUICKSTART_SNIPPETS[tab]}</code>
              </pre>
            </div>
          </div>
        </section>

        <section id="endpoints" className="tf-section">
          <div className="tf-container">
            <div className="tf-section-header">
              <h2 className="tf-h2">REST Endpoint Directory</h2>
              <p className="tf-section-desc">
                Complete overview of core v1 endpoints. Visit{' '}
                <a className="tf-accent-link" href="/api/docs">
                  /api/docs
                </a>{' '}
                for full interactive request builders and response schemas.
              </p>
            </div>

            <div className="tf-table-wrap">
              <table className="tf-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Min Role</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {ENDPOINTS.map((ep) => (
                    <tr key={`${ep.method}-${ep.path}`}>
                      <td>
                        <span className={`tf-badge tf-badge-${ep.method.toLowerCase()}`}>
                          {ep.method}
                        </span>
                      </td>
                      <td>
                        <code className="tf-mono-inline">{ep.path}</code>
                      </td>
                      <td>
                        <span className="tf-role-chip">{ep.role}</span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{ep.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="rbac" className="tf-section">
          <div className="tf-container">
            <div className="tf-section-header">
              <h2 className="tf-h2">Workspace RBAC Matrix</h2>
              <p className="tf-section-desc">
                Role hierarchy is strictly enforced inside the service layer, including protection
                against demoting or removing the last workspace owner.
              </p>
            </div>

            <div className="tf-table-wrap">
              <table className="tf-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>owner</th>
                    <th>admin</th>
                    <th>member</th>
                    <th>viewer</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Read workspaces, projects, tasks, labels, comments & activities</td>
                    <td>Allowed</td>
                    <td>Allowed</td>
                    <td>Allowed</td>
                    <td>Allowed</td>
                  </tr>
                  <tr>
                    <td>Create projects, labels, tasks, & comments</td>
                    <td>Allowed</td>
                    <td>Allowed</td>
                    <td>Allowed</td>
                    <td>Denied</td>
                  </tr>
                  <tr>
                    <td>Update projects, manage members (non-owner), delete any task</td>
                    <td>Allowed</td>
                    <td>Allowed</td>
                    <td>Reporter only (tasks)</td>
                    <td>Denied</td>
                  </tr>
                  <tr>
                    <td>Assign owner role & soft-delete workspace</td>
                    <td>Allowed</td>
                    <td>Denied</td>
                    <td>Denied</td>
                    <td>Denied</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="tf-footer">
        <div className="tf-container tf-footer-inner">
          <span>TaskFlow REST API · TanStack Start · Rsbuild · pnpm · PostgreSQL</span>
          <div style={{ display: 'flex', gap: 20 }}>
            <a className="tf-accent-link" href="/api/health">
              /api/health
            </a>
            <a className="tf-accent-link" href="/api/openapi.json">
              /api/openapi.json
            </a>
            <a className="tf-accent-link" href="/api/docs">
              /api/docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
