<div align="center">

<h1>TaskFlow API</h1>

<p>
  Multi-tenant <strong>Task &amp; Project Management REST API</strong> built with
  <strong>TanStack Start Server Routes</strong>, <strong>Rsbuild (Rspack)</strong>,
  <strong>Nitro</strong>, <strong>PostgreSQL</strong>, <strong>Drizzle ORM</strong>,
  <strong>Zod</strong>, and <strong>Better Auth</strong>.
</p>

<p>
  <a href="https://tanstack.com/start"><img src="https://img.shields.io/badge/TanStack%20Start-FF4154?style=for-the-badge&amp;logo=reactquery&amp;logoColor=white" alt="TanStack Start" /></a>
  <a href="https://rsbuild.rs"><img src="https://img.shields.io/badge/Rsbuild%20%28Rspack%29-E86F00?style=for-the-badge&amp;logo=rust&amp;logoColor=white" alt="Rsbuild (Rspack)" /></a>
  <a href="https://nitro.build"><img src="https://img.shields.io/badge/Nitro-18181B?style=for-the-badge&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI0ZBQ0MxNSI%2BPHBhdGggZD0iTTEzIDJMNC41IDEzLjVoNkw5IDIybDEwLjUtMTJoLTZMMTMgMnoiLz48L3N2Zz4%3D" alt="Nitro" /></a>
  <a href="https://www.postgresql.org"><img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&amp;logo=postgresql&amp;logoColor=white" alt="PostgreSQL" /></a>
  <br />
  <a href="https://orm.drizzle.team"><img src="https://img.shields.io/badge/Drizzle%20ORM-C5F74F?style=for-the-badge&amp;logo=drizzle&amp;logoColor=141413" alt="Drizzle ORM" /></a>
  <a href="https://zod.dev"><img src="https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&amp;logo=zod&amp;logoColor=white" alt="Zod" /></a>
  <a href="https://www.better-auth.com"><img src="https://img.shields.io/badge/Better%20Auth-141413?style=for-the-badge&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI0ZGRkZGRiIgZmlsbC1ydWxlPSJldmVub2RkIj48cGF0aCBkPSJNMTIgMkw0IDV2Ni4wOWMwIDUuMDUgMy40MSA5Ljc2IDggMTAuOTEgNC41OS0xLjE1IDgtNS44NiA4LTEwLjkxVjVsLTgtM3ptLTEuMSAxMy41bC0zLjQtMy40IDEuNDEtMS40MSAxLjk5IDEuOTkgNC41OS00LjU5IDEuNDEgMS40MS02IDZ6Ii8%2BPC9zdmc%2B" alt="Better Auth" /></a>
  <a href="https://spec.openapis.org/oas/v3.1.0"><img src="https://img.shields.io/badge/OpenAPI%203.1-6BA539?style=for-the-badge&amp;logo=openapiinitiative&amp;logoColor=white" alt="OpenAPI 3.1" /></a>
</p>

<p>
  TaskFlow follows an <strong>API-first, type-safe</strong> architecture where Zod schemas act as
  the single source of truth for both runtime validation and live <strong>OpenAPI 3.1.0</strong>
  specification generation—complete with an interactive <strong>Scalar API Reference</strong>
  (<code>/api/docs</code>) and a built-in <strong>Developer Portal</strong> (<code>/</code>).
</p>

</div>

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start (Local Development)](#quick-start-local-development)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [API Overview & Endpoints](#api-overview--endpoints)
- [Response Envelope & Error Codes](#response-envelope--error-codes)
- [Authentication](#authentication)
- [RBAC & Multi-Tenant Security](#rbac--multi-tenant-security)
- [Database Schema](#database-schema)
- [Testing & Verification](#testing--verification)
- [Deployment (Vercel)](#deployment-vercel)
- [Additional Documentation](#additional-documentation)
- [License](#license)

---

## Features

- **Multi-Tenant Workspace Isolation & 4-Tier RBAC** — `owner`, `admin`, `member`, and `viewer` roles enforced in the service layer. Every direct resource route (`/api/v1/projects/:projectId`, `/api/v1/tasks/:taskId`, `/api/v1/labels/:labelId`, `/api/v1/comments/:commentId`) resolves its parent workspace to prevent IDOR across tenants, and protects workspaces from demoting or removing their last `owner`.
- **Dual-Mode Authentication (Better Auth)** — Supports HTTP-only session cookies for web apps, `Authorization: Bearer <token>` via the `set-auth-token` header for mobile/CLI clients, and signed JWTs via `/api/auth/token`.
- **Atomic Task Numbering** — Transactional increment of `projects.task_counter` guarantees collision-free sequential task codes per project (e.g., `TF-1`, `TF-2`).
- **Soft Deletes with Partial Unique Indexes** — Workspaces, projects, tasks, and comments use `deleted_at` timestamps; PostgreSQL partial unique indexes (`WHERE deleted_at IS NULL`) allow reusing slugs and project keys after deletion.
- **Rich Querying & Pagination** — Standardized `?page=&limit=` pagination (max `100`), keyword search (`?q=`), multi-field filtering (status, priority, assignee, label, due date range), and allowlisted sorting (`?sort=-createdAt`).
- **Zero-Drift OpenAPI 3.1.0 & Interactive Docs** — Live OpenAPI specification at `/api/openapi.json`, interactive Scalar UI at `/api/docs`, and an editorial Developer Portal at `/`.
- **Append-Only Audit Trail** — `activity_logs` records workspace, member, project, task, label, and comment mutations with structured `jsonb` metadata.
- **Production Hardening** — Request-ID tracing (`X-Request-Id`), Pino structured JSON logging with automatic secret redaction, strict CORS allowlists, security headers, and per-client rate limiting.

---

## Tech Stack

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Runtime & Package Manager** | Node.js `>= 20.19.0`, `pnpm` (`>= 9.0.0`, pinned `12.30.1`) | ESM (`"type": "module"`), strict lockfile |
| **Framework & Routing** | `@tanstack/react-start`, `@tanstack/react-router` | File-based Web Standard `Request` / `Response` Server Routes |
| **Build & Server Engine** | `@rsbuild/core` (Rspack), `@rsbuild/plugin-react`, `nitro` | Fast builds and Vercel-ready server output |
| **Language** | TypeScript `5.8` | `strict: true`, `noUncheckedIndexedAccess: true` |
| **Database & ORM** | PostgreSQL `16`, `drizzle-orm`, `drizzle-kit`, `postgres` | SQL-first migrations, pooler/serverless auto-detection |
| **Validation & OpenAPI** | `zod` v4, `@asteasolutions/zod-to-openapi`, Scalar | `.strict()` DTOs synced to OpenAPI 3.1.0 |
| **Authentication** | `better-auth` | `drizzleAdapter`, `emailAndPassword`, `bearer`, `jwt` plugins |
| **Logging** | `pino` | Structured JSON logs with credential redaction |
| **Testing & Code Quality** | `vitest`, `@biomejs/biome` | Unit, PostgreSQL integration, contract tests, lint & format |

---

## Architecture

```mermaid
flowchart LR
    Client["REST Client / Portal / Scalar UI"] --> ReqCtx["requestContextMiddleware (X-Request-Id, CORS, Logging, Error Normalization)"]
    ReqCtx --> RateLimit["Rate Limiter (Auth: 10/min · API: 120/min)"]
    RateLimit --> AuthMW["authMiddleware (Better Auth Session / Bearer)"]
    AuthMW --> Route["TanStack Start Server Route (src/routes/api/...)"]
    Route --> Zod["Zod Strict Validator (Params, Query, Body)"]
    Zod --> Service["Service Layer (Business Logic, RBAC, Anti-IDOR)"]
    Service --> Drizzle["Drizzle ORM (Parameterized SQL & Transactions)"]
    Drizzle --> PG[("PostgreSQL 16")]
    Service --> Audit["Activity Logger (activity_logs)"]
    Audit --> Drizzle
```

---

## Project Structure

```text
capstone/
├── PRD.md                                  # Product Requirements Document
├── docs/
│   ├── design.md                           # Editorial design system & typography spec
│   └── fonts/                              # Variable web font source files (.woff2)
├── docker/
│   └── init-db.sql                         # Auto-creates `taskflow_test` DB in Docker
├── docker-compose.yml                      # Local PostgreSQL 16 container
├── drizzle/                                # Generated SQL migrations & metadata
├── public/fonts/                           # Served variable web fonts for Portal & /api/docs
├── drizzle.config.ts                       # Drizzle Kit migration config
├── rsbuild.config.ts                       # Rsbuild + TanStack Start + Nitro config
├── vercel.json                             # Vercel deployment config (tanstack-start)
├── vitest.config.ts                        # Vitest test runner config
├── biome.json                              # Biome linter & formatter config
├── tsconfig.json                           # Strict TypeScript config (`@/*` -> `src/*`)
├── .env.example                            # Environment variable template
└── src/
    ├── router.tsx                          # TanStack Router setup
    ├── routeTree.gen.ts                    # Auto-generated route tree (do not edit manually)
    ├── styles/                             # Design tokens, fonts, and portal CSS
    ├── routes/
    │   ├── __root.tsx                      # Root HTML layout
    │   ├── index.tsx                       # Developer Portal UI (/)
    │   └── api/
    │       ├── health.ts                   # GET /api/health
    │       ├── openapi[.]json.ts           # GET /api/openapi.json
    │       ├── docs.ts                     # GET /api/docs (Scalar UI)
    │       ├── auth/$.ts                   # GET, POST /api/auth/* (Better Auth)
    │       └── v1/
    │           ├── users/me.ts
    │           ├── workspaces/
    │           │   ├── index.ts
    │           │   └── $workspaceId/
    │           │       ├── index.ts
    │           │       ├── projects.ts
    │           │       ├── labels.ts
    │           │       ├── activities.ts
    │           │       └── members/
    │           │           ├── index.ts
    │           │           └── $memberId.ts
    │           ├── projects/$projectId/
    │           │   ├── index.ts
    │           │   └── tasks.ts
    │           ├── tasks/$taskId/
    │           │   ├── index.ts
    │           │   ├── comments.ts
    │           │   └── labels/$labelId.ts
    │           ├── labels/$labelId.ts
    │           └── comments/$commentId.ts
    ├── server/
    │   ├── auth/auth.ts                    # Better Auth configuration
    │   ├── db/
    │   │   ├── index.ts                    # postgres.js client, Drizzle instance & health check
    │   │   ├── seed.ts                     # Idempotent development seed script
    │   │   └── schema/                     # auth, workspaces, projects, tasks, activities
    │   ├── middleware/                     # request-context, cors, rate-limit, auth
    │   ├── schemas/                        # Zod DTOs & OpenAPI metadata
    │   ├── services/                       # rbac, user, workspace, project, task, label, comment, activity
    │   ├── openapi/registry.ts             # OpenAPI 3.1.0 document generator
    │   └── lib/                            # env, errors, logger, pagination, response
    └── tests/
        ├── unit/                           # helpers, openapi, rbac, schemas
        └── integration/                    # services.integration.test.ts (PostgreSQL)
```

---

## Prerequisites

- **Node.js** `>= 20.19.0`
- **pnpm** `>= 9.0.0` (recommended: enable Corepack via `corepack enable` so `pnpm@12.30.1` is used automatically)
- **PostgreSQL 16+** (via Docker Compose or a hosted instance such as Supabase / Neon)

---

## Quick Start (Local Development)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and set a strong `BETTER_AUTH_SECRET` (at least 32 characters):

```bash
cp .env.example .env
```

*(On Windows PowerShell: `Copy-Item .env.example .env`)*

### 3. Start PostgreSQL

Start the bundled PostgreSQL 16 container (automatically initializes both `taskflow` and `taskflow_test` databases via `docker/init-db.sql`):

```bash
docker compose up -d
```

### 4. Run database migrations & seed sample data

```bash
pnpm db:migrate
pnpm db:seed
```

The seed script is idempotent and creates:
- **Owner account**: `nadia@taskflow.dev` / `TaskFlow123!`
- **Member account**: `budi@taskflow.dev` / `TaskFlow123!`
- **Workspace**: `Engineering Core` (`slug: engineering-core`)
- **Project**: `TaskFlow API v1` (`key: TF`), 3 labels, 3 sample tasks (`TF-1`–`TF-3`), and 1 comment

### 5. Start the development server

```bash
pnpm dev
```

Once running on `http://localhost:3000`:
- **Developer Portal**: `http://localhost:3000/`
- **Interactive API Docs (Scalar)**: `http://localhost:3000/api/docs`
- **OpenAPI 3.1.0 JSON**: `http://localhost:3000/api/openapi.json`
- **Health Check**: `http://localhost:3000/api/health`

---

## Environment Variables

Validated at startup via Zod in `src/server/lib/env.ts`:

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `3000` | HTTP server port |
| `DATABASE_URL` | Yes | `postgres://postgres:postgres@localhost:5432/taskflow` | Primary PostgreSQL connection string (also falls back to `POSTGRES_URL`) |
| `DATABASE_URL_UNPOOLED` | Optional | — | Direct (non-pooled) PostgreSQL URL used by `drizzle-kit` migrations (also falls back to `POSTGRES_URL_NON_POOLING`) |
| `TEST_DATABASE_URL` | Test | `postgres://postgres:postgres@localhost:5432/taskflow_test` | Isolated PostgreSQL database used when `NODE_ENV=test` |
| `BETTER_AUTH_SECRET` | Yes (Prod) | Dev fallback | Signing & encryption secret for Better Auth (**minimum 32 characters**) |
| `BETTER_AUTH_URL` | Yes (Prod) | `http://localhost:3000` | Base URL for auth issuer/callbacks (auto-derived from `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` on Vercel) |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:3000,http://localhost:5173` | Comma-separated allowed origins (never `*` when credentials are enabled) |
| `LOG_LEVEL` | No | `info` | Pino log level: `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent` (forced to `silent` in `test`) |

> **Connection Pooler Support:** `src/server/db/index.ts` automatically disables prepared statements (`prepare: false`) when `DATABASE_URL` points to a PgBouncer/transaction pooler (`-pooler.`, `pgbouncer=true`, or port `:6543/`) and tunes pool limits for serverless runtimes.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Rsbuild development server with HMR |
| `pnpm build` | Build production client & Nitro server bundle |
| `pnpm preview` | Preview the production build locally |
| `pnpm typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `pnpm lint` | Run Biome lint & formatting checks |
| `pnpm lint:fix` | Auto-fix lint and formatting issues with Biome |
| `pnpm test` | Run Vitest unit, contract, and integration test suites once |
| `pnpm test:watch` | Run Vitest in interactive watch mode |
| `pnpm db:generate` | Generate Drizzle SQL migrations from `src/server/db/schema/` |
| `pnpm db:migrate` | Apply pending SQL migrations in `drizzle/` |
| `pnpm db:push` | Push schema directly to PostgreSQL without generating migration files |
| `pnpm db:studio` | Launch Drizzle Studio database browser |
| `pnpm db:seed` | Populate sample development data (`src/server/db/seed.ts`) |

---

## API Overview & Endpoints

### Portal, System & OpenAPI (Public)

| Method | Endpoint | Description | Success |
| :--- | :--- | :--- | :---: |
| `GET` | `/` | Developer Portal UI with live health status & endpoint directory | `200` |
| `GET` | `/api/health` | Application uptime, timestamp, and PostgreSQL `SELECT 1` latency (`503` if DB unreachable) | `200` / `503` |
| `GET` | `/api/openapi.json` | Dynamically generated OpenAPI 3.1.0 specification | `200` |
| `GET` | `/api/docs` | Interactive Scalar API Reference UI | `200` |

### Authentication (Better Auth — `/api/auth/*`)

Rate limit: **10 requests / minute** per client.

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/sign-up/email` | Public | Register a new user (`name`, `email`, `password` 8–128 chars) |
| `POST` | `/api/auth/sign-in/email` | Public | Sign in; returns session cookie and `set-auth-token` header |
| `POST` | `/api/auth/sign-out` | Auth | Revoke active session |
| `GET` | `/api/auth/get-session` | Auth | Get current Better Auth session & user |
| `GET` | `/api/auth/token` | Auth | Issue a signed JWT for stateless API consumers |

### Users (`/api/v1/users`)

| Method | Endpoint | Auth | Description | Success |
| :--- | :--- | :---: | :--- | :---: |
| `GET` | `/api/v1/users/me` | Auth | Get authenticated profile & active `workspaceCount` | `200` |
| `PATCH` | `/api/v1/users/me` | Auth | Update `name` and/or `image` | `200` |

### Workspaces & Members (`/api/v1/workspaces`)

Rate limit across `/api/v1/*`: **120 requests / minute** per client.

| Method | Endpoint | Min Role | Description | Success |
| :--- | :--- | :---: | :--- | :---: |
| `GET` | `/api/v1/workspaces` | Auth | List active workspaces (`?page&limit&q&sort`, sort: `createdAt`, `updatedAt`, `name`) | `200` |
| `POST` | `/api/v1/workspaces` | Auth | Create workspace (`name`, `slug`, `description?`); creator becomes `owner` | `201` |
| `GET` | `/api/v1/workspaces/:workspaceId` | `viewer` | Get workspace detail with `memberCount` & `projectCount` | `200` |
| `PATCH` | `/api/v1/workspaces/:workspaceId` | `admin` | Update workspace `name`, `slug`, or `description` | `200` |
| `DELETE` | `/api/v1/workspaces/:workspaceId` | `owner` | Soft-delete workspace | `204` |
| `GET` | `/api/v1/workspaces/:workspaceId/members` | `viewer` | List workspace members (`?role&q&page&limit`) | `200` |
| `POST` | `/api/v1/workspaces/:workspaceId/members` | `admin` | Add registered user by `email` or `userId` with `role` | `201` |
| `PATCH` | `/api/v1/workspaces/:workspaceId/members/:memberId` | `admin` | Update member role (`:memberId` accepts UUID or `me`; protects last `owner`) | `200` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/members/:memberId` | `admin` / Self | Remove member or leave workspace (`:memberId` accepts UUID or `me`; protects last `owner`) | `204` |
| `GET` | `/api/v1/workspaces/:workspaceId/activities` | `viewer` | Paginated audit log (`?entityType&actorId&page&limit`) | `200` |

### Projects (`/api/v1/workspaces/:workspaceId/projects`, `/api/v1/projects/:projectId`)

| Method | Endpoint | Min Role | Description | Success |
| :--- | :--- | :---: | :--- | :---: |
| `GET` | `/api/v1/workspaces/:workspaceId/projects` | `viewer` | List projects (`?status&q&sort&page&limit`, sort: `createdAt`, `updatedAt`, `name`, `key`) | `200` |
| `POST` | `/api/v1/workspaces/:workspaceId/projects` | `member` | Create project (`name`, `key` matching `^[A-Z][A-Z0-9]{1,9}$`, `description?`) | `201` |
| `GET` | `/api/v1/projects/:projectId` | `viewer` | Get project detail with `taskCounts` grouped by status | `200` |
| `PATCH` | `/api/v1/projects/:projectId` | `admin` | Update `name`, `description`, or `status` (`active`, `completed`, `archived`) | `200` |
| `DELETE` | `/api/v1/projects/:projectId` | `admin` | Soft-delete project | `204` |

### Tasks (`/api/v1/projects/:projectId/tasks`, `/api/v1/tasks/:taskId`)

| Method | Endpoint | Min Role | Description | Success |
| :--- | :--- | :---: | :--- | :---: |
| `GET` | `/api/v1/projects/:projectId/tasks` | `viewer` | List tasks (`?status&priority&assigneeId&labelId&dueBefore&dueAfter&q&sort&page&limit`, sort: `position`, `createdAt`, `updatedAt`, `dueDate`, `priority`, `taskNumber`) | `200` |
| `POST` | `/api/v1/projects/:projectId/tasks` | `member` | Create task with atomic `taskNumber` (`title`, `description?`, `status?`, `priority?`, `assigneeId?`, `dueDate?`, `position?`, `labelIds?`) | `201` |
| `GET` | `/api/v1/tasks/:taskId` | `viewer` | Get full task detail including `labels`, `assignee`, `reporter`, and `commentCount` | `200` |
| `PATCH` | `/api/v1/tasks/:taskId` | `member` | Partial update of task fields, status/position, or assignee | `200` |
| `DELETE` | `/api/v1/tasks/:taskId` | `admin` / Reporter | Soft-delete task | `204` |

### Labels & Comments

| Method | Endpoint | Min Role | Description | Success |
| :--- | :--- | :---: | :--- | :---: |
| `GET` | `/api/v1/workspaces/:workspaceId/labels` | `viewer` | List workspace labels | `200` |
| `POST` | `/api/v1/workspaces/:workspaceId/labels` | `member` | Create label (`name`, `color` `#RRGGBB`, default `#D97757`) | `201` |
| `PATCH` | `/api/v1/labels/:labelId` | `admin` | Update label `name` or `color` | `200` |
| `DELETE` | `/api/v1/labels/:labelId` | `admin` | Delete label and detach from tasks | `204` |
| `POST` | `/api/v1/tasks/:taskId/labels/:labelId` | `member` | Attach workspace label to task (idempotent: `201` on attach, `200` if already attached) | `201` / `200` |
| `DELETE` | `/api/v1/tasks/:taskId/labels/:labelId` | `member` | Detach label from task | `204` |
| `GET` | `/api/v1/tasks/:taskId/comments` | `viewer` | List task comments (`?page&limit`) | `200` |
| `POST` | `/api/v1/tasks/:taskId/comments` | `member` | Add comment (`content`, 1–5000 chars) | `201` |
| `PATCH` | `/api/v1/comments/:commentId` | Author | Edit own comment | `200` |
| `DELETE` | `/api/v1/comments/:commentId` | Author / `admin` | Soft-delete comment | `204` |

---

## Response Envelope & Error Codes

### Single Resource (`200` / `201`)

```json
{
  "data": {
    "id": "0194f1a2-7c4e-7b80-9a11-3d2e8a1b4f90",
    "code": "TF-1",
    "title": "Publish OpenAPI 3.1.0 specification & Scalar docs",
    "status": "in_progress",
    "priority": "urgent"
  },
  "meta": {
    "requestId": "req_8c91f2a4b01e4d37"
  }
}
```

### Paginated Collection (`200`)

```json
{
  "data": [],
  "meta": {
    "requestId": "req_8c91f2a4b01e4d37",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### Error Envelope (`4xx` / `5xx`)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid",
    "details": [
      {
        "field": "priority",
        "message": "Invalid option: expected one of \"low\"|\"medium\"|\"high\"|\"urgent\""
      }
    ],
    "requestId": "req_8c91f2a4b01e4d37"
  }
}
```

| HTTP Status | Error Code | Trigger |
| :---: | :--- | :--- |
| `400` | `BAD_REQUEST` / `INVALID_JSON` | Malformed JSON, empty body, or foreign key reference failure (`23503`) |
| `401` | `UNAUTHORIZED` | Missing, invalid, or expired session / Bearer token |
| `403` | `FORBIDDEN` | Non-member workspace access or insufficient RBAC role |
| `404` | `NOT_FOUND` | Resource does not exist or has been soft-deleted |
| `409` | `CONFLICT` | Duplicate unique value (`23505`: slug, key, member, label) or last-owner invariant |
| `422` | `VALIDATION_ERROR` | Zod schema validation failure or invalid Postgres syntax (`22P02`) |
| `429` | `RATE_LIMITED` | Exceeded rate limit (includes `Retry-After` header) |
| `500` | `INTERNAL_ERROR` | Unhandled server error (details logged server-side only) |

---

## Authentication

Sign in with email & password and inspect the `set-auth-token` response header:

```bash
curl -i -X POST http://localhost:3000/api/auth/sign-in/email \
  -H "Content-Type: application/json" \
  -d '{"email":"nadia@taskflow.dev","password":"TaskFlow123!"}'
```

Pass the token in the `Authorization` header on all `/api/v1/*` requests:

```bash
curl http://localhost:3000/api/v1/workspaces \
  -H "Authorization: Bearer <token>"
```

To request a signed JWT (e.g., for downstream stateless verification):

```bash
curl http://localhost:3000/api/auth/token \
  -H "Authorization: Bearer <token>"
```

---

## RBAC & Multi-Tenant Security

| Operation | `owner` | `admin` | `member` | `viewer` |
| :--- | :---: | :---: | :---: | :---: |
| Read workspace, members, projects, tasks, labels, comments, activities | Yes | Yes | Yes | Yes |
| Update workspace (`PATCH`) | Yes | Yes | No | No |
| Soft-delete workspace (`DELETE`) | Yes | No | No | No |
| Add / update role / remove members | Yes | Yes *(non-owner)* | No | No |
| Leave workspace (`DELETE .../members/me`) | Yes *(if another owner exists)* | Yes | Yes | Yes |
| Create project (`POST`) | Yes | Yes | Yes | No |
| Update / delete project (`PATCH`, `DELETE`) | Yes | Yes | No | No |
| Create label | Yes | Yes | Yes | No |
| Update / delete label | Yes | Yes | No | No |
| Create / update task, attach/detach labels | Yes | Yes | Yes | No |
| Delete task | Yes | Yes | Reporter only | No |
| Create comment | Yes | Yes | Yes | No |
| Edit comment | Author only | Author only | Author only | No |
| Delete comment | Yes | Yes | Author only | Author only |

---

## Database Schema

Defined with Drizzle ORM in `src/server/db/schema/` (13 PostgreSQL tables and 4 enums):

- **Better Auth tables (`auth.ts`)**: `users`, `sessions`, `accounts`, `verifications`, `jwks`
- **Workspaces (`workspaces.ts`)**: `workspaces`, `workspace_members` — enum `workspace_role` (`owner`, `admin`, `member`, `viewer`)
- **Projects (`projects.ts`)**: `projects` — enum `project_status` (`active`, `completed`, `archived`)
- **Tasks, Labels & Comments (`tasks.ts`)**: `tasks`, `labels`, `task_labels`, `task_comments` — enums `task_status` (`backlog`, `todo`, `in_progress`, `in_review`, `done`, `cancelled`), `task_priority` (`low`, `medium`, `high`, `urgent`)
- **Audit Trail (`activities.ts`)**: `activity_logs` (`workspace`, `member`, `project`, `task`, `comment`, `label`)

---

## Testing & Verification

The Vitest test suite (`src/tests/`) includes:
- **Unit tests (`src/tests/unit/`)**: Zod schema validation, RBAC permission matrix, pagination/error/rate-limit helpers, and OpenAPI 3.1.0 contract verification.
- **Integration tests (`src/tests/integration/services.integration.test.ts`)**: End-to-end PostgreSQL tests verifying workspace creation, member RBAC, anti-IDOR isolation, last-owner protection, atomic `taskNumber` generation, filtering/sorting/pagination, comments, labels, soft-deletes, and audit logs. Automatically runs when `TEST_DATABASE_URL` is reachable.

### Apply migrations to the test database

Make sure `taskflow_test` has the latest schema before running integration tests (setting `DATABASE_URL_UNPOOLED` overrides any pooled URL in `.env`):

```bash
# macOS / Linux
DATABASE_URL_UNPOOLED=postgres://postgres:postgres@localhost:5432/taskflow_test pnpm db:migrate
```

```powershell
# Windows PowerShell
$env:DATABASE_URL_UNPOOLED="postgres://postgres:postgres@localhost:5432/taskflow_test"; pnpm db:migrate
```

### Run full verification gate

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

---

## Deployment (Vercel)

This project is pre-configured for **Vercel** via `vercel.json` (`"framework": "tanstack-start"`) and Nitro (`nitro/rsbuild` in `rsbuild.config.ts`).

1. Provision a managed PostgreSQL database (e.g., Supabase or Neon).
2. Configure environment variables in Vercel Project Settings:
   - `DATABASE_URL` — pooled connection string for serverless runtime
   - `DATABASE_URL_UNPOOLED` — direct non-pooled connection string for running `pnpm db:migrate`
   - `BETTER_AUTH_SECRET` — cryptographically random string (`>= 32` characters)
   - `BETTER_AUTH_URL` — production URL (or leave unset to auto-resolve from `VERCEL_PROJECT_PRODUCTION_URL`)
   - `CORS_ALLOWED_ORIGINS` — comma-separated frontend origins
3. Run migrations against your production database (`pnpm db:migrate`), then deploy via Vercel Git integration or `vercel --prod`.

---

## Additional Documentation

- [Product Requirements Document (`PRD.md`)](./PRD.md) — Full product specification, architecture decisions, and acceptance criteria.
- [Design System & Visual Guidelines (`docs/design.md`)](./docs/design.md) — Editorial Warmth typography, color tokens, and layout specifications for the Developer Portal and Scalar docs.
- [Security Policy (`SECURITY.md`)](./SECURITY.md) — Vulnerability disclosure process, built-in security controls, and production hardening checklist.

---

## License

Licensed under the [MIT License](./LICENSE) © 2026 **Igneous Labs**.
