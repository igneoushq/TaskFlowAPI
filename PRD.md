# Product Requirements Document (PRD)
# TaskFlow API — REST API Sistem Manajemen Tugas & Proyek

| Atribut | Detail |
| :--- | :--- |
| **Nama Proyek** | TaskFlow REST API (`taskflow-api`) |
| **Versi Dokumen** | `1.0.0` |
| **Status** | Approved for Implementation |
| **Tanggal** | 23 Desember 2026 |
| **Pendekatan Arsitektur** | API-First (TanStack Start Server Routes) + OpenAPI 3.1 |
| **Tech Stack Utama** | TanStack Start, TanStack Router, Rsbuild (Rspack), TypeScript, PostgreSQL, Drizzle ORM, Zod, Better Auth |
| **Package Manager** | `pnpm` |

---

## 1. Ringkasan Eksekutif

**TaskFlow API** adalah layanan REST API multi-tenant berbasis **Workspaces, Projects, dan Tasks** untuk mendukung aplikasi manajemen proyek dan kolaborasi tim. Layanan ini dirancang dengan pendekatan **API-First**, **type-safe end-to-end**, dan dibangun di atas **TanStack Start Server Routes** menggunakan **Rsbuild** (bertenaga Rspack) sebagai build tool serta **pnpm** sebagai package manager.

Seluruh endpoint HTTP menggunakan standar Web `Request` / `Response`, divalidasi secara ketat di runtime dengan **Zod**, disimpan secara relasional di **PostgreSQL** melalui **Drizzle ORM**, diamankan dengan **Better Auth** (mendukung sesi dan `Authorization: Bearer <token>` / JWT), serta terdokumentasi otomatis melalui spesifikasi **OpenAPI 3.1.0** dan antarmuka dokumentasi interaktif.

---

## 2. Latar Belakang, Tujuan, & Batasan Ruang Lingkup

### 2.1 Pernyataan Masalah
Pengembangan aplikasi manajemen proyek modern membutuhkan backend REST API yang:
1. Memisahkan data antar tim secara aman (*multi-workspace isolation*) dengan kontrol akses berbasis peran (RBAC).
2. Memiliki kontrak API yang tegas dan sinkron antara implementasi kode, validasi input, dan dokumentasi OpenAPI agar tidak terjadi *schema drift*.
3. Mendukung alur kerja developer yang cepat (*fast cold start*, HMR cepat, type-checking ketat, dan instalasi dependensi deterministik).

### 2.2 Tujuan Produk & Metrik Keberhasilan
| Tujuan | Indikator Keberhasilan (KPI) |
| :--- | :--- |
| **Keandalan Kontrak API** | 100% endpoint publik memiliki skema Zod untuk request/response dan terdaftar otomatis di `/api/openapi.json`. |
| **Keamanan Multi-Tenant** | 0 celah IDOR lintas workspace; setiap operasi resource diverifikasi terhadap keanggotaan dan peran workspace. |
| **Performa Respons** | Latency p95 `< 150 ms` untuk endpoint `GET` (read) dan `< 250 ms` untuk endpoint `POST`/`PATCH`/`DELETE` (write) pada beban standar. |
| **Kualitas & Uji Otomatis** | 100% endpoint inti tercakup integration test terhadap PostgreSQL; `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus tanpa error. |

### 2.3 Target Konsumen API
- Aplikasi Frontend Web (SPA / SSR yang menggunakan TanStack Query / `fetch`).
- Aplikasi Mobile (iOS / Android / Flutter / React Native) melalui `Authorization: Bearer <token>`.
- Klien pihak ketiga, automasi CI/CD, atau pengujian manual melalui Scalar / Swagger UI, Postman, dan `curl`.

### 2.4 Ruang Lingkup & Non-Goals (Out of Scope v1.0)
**Termasuk dalam v1.0:**
- Autentikasi pengguna (register, login, logout, session, JWT/Bearer token) & profil pengguna.
- CRUD Workspaces, manajemen anggota workspace, dan Role-Based Access Control (RBAC).
- CRUD Projects, Tasks, Labels, Comments, serta Audit Trail (`activity_logs`).
- Filtering, sorting, full-text/keyword search, dan pagination terstandar.
- Endpoint Health Check (`/api/health`), OpenAPI JSON (`/api/openapi.json`), dan Interactive Docs (`/api/docs`).

**Tidak termasuk dalam v1.0 (Non-Goals):**
- Aplikasi Frontend UI manajemen tugas (hanya halaman dokumentasi API `/api/docs`).
- Real-time WebSocket / Server-Sent Events (SSE) untuk kolaborasi langsung.
- Upload file/lampiran biner ke Object Storage (S3/R2) — dapat ditambahkan di v1.1.
- Sistem notifikasi email/push eksternal (SMTP/FCM) dan billing/subscription.

---

## 3. Arsitektur Teknis & Tech Stack

### 3.1 Daftar Tech Stack Resmi

| Kategori | Teknologi / Paket | Versi Target | Peran & Alasan Pemilihan |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | `>= 22 LTS` (min `20.19`) | Dukungan native ESM, Web `Request`/`Response`, dan stabilitas LTS. |
| **Package Manager** | `pnpm` | `>= 9.x` / `10.x` | Instalasi cepat, hemat disk, `pnpm-lock.yaml` deterministik, mencegah *phantom dependencies*. |
| **Build Tool** | `@rsbuild/core` + `@rsbuild/plugin-react` | `^2.x` | Build tool berbasis Rust (Rspack) untuk kompilasi client & server yang sangat cepat. |
| **Framework & Routing** | `@tanstack/react-start` + `@tanstack/react-router` | `^1.x` | File-based Server Routes (`createFileRoute`) dengan `server.middleware` dan `server.handlers` berbasis Web Standard API, terintegrasi resmi dengan Rsbuild via `@tanstack/react-start/plugin/rsbuild`. |
| **Bahasa** | TypeScript | `^5.7+` | Strict typing (`strict: true`, `noUncheckedIndexedAccess: true`). |
| **Database** | PostgreSQL | `16+` | RDBMS tangguh untuk data relasional, transaksi ACID, partial unique index, dan JSONB. |
| **ORM & Migrasi** | `drizzle-orm` + `drizzle-kit` + `postgres` (atau `pg`) | Terbaru stabil | Zero-overhead SQL-first ORM, tipe otomatis dari skema, migrasi SQL eksplisit. |
| **Validasi & OpenAPI** | `zod` + `@asteasolutions/zod-to-openapi` + `@scalar/api-reference` (atau Swagger UI) | Terbaru stabil | *Single source of truth*: satu skema Zod digunakan untuk validasi runtime sekaligus menghasilkan spesifikasi OpenAPI 3.1.0. |
| **Autentikasi** | `better-auth` (`drizzleAdapter`, `bearer`, `jwt` plugins) | Terbaru stabil | Autentikasi aman (hashing `scrypt`), mendukung Cookie Session sekaligus `Authorization: Bearer <token>` & JWT untuk klien REST API. |
| **Logging** | `pino` | Terbaru stabil | Structured JSON logging berperforma tinggi dengan korelasi `X-Request-Id`. |
| **Testing** | `vitest` | Terbaru stabil | Unit test, integration test Server Routes, dan contract test OpenAPI. |
| **Lint & Format** | `@biomejs/biome` | Terbaru stabil | Linter & formatter berbasis Rust yang cepat dan konsisten dengan ekosistem Rsbuild. |

### 3.2 Diagram Arsitektur Aliran Request

```mermaid
flowchart LR
    Client["REST Client / Mobile / Docs UI"] --> MW1["Global & Route Middleware (Request ID, CORS, Rate Limit, Error Handler)"]
    MW1 --> MW2["Auth Middleware (Better Auth Session / Bearer JWT)"]
    MW2 --> Route["TanStack Start Server Route Handler (src/routes/api/...)"]
    Route --> Val["Zod Request Validator (Params, Query, Body)"]
    Val --> Svc["Service Layer (Business Logic & RBAC Check)"]
    Svc --> DB["Drizzle ORM (Typed SQL Queries & Transactions)"]
    DB --> PG[("PostgreSQL 16+")]
    Svc --> Audit["Activity Logger (activity_logs)"]
    Audit --> DB
```

### 3.3 Konfigurasi Inti Proyek

#### `rsbuild.config.ts`
Menggunakan adapter resmi TanStack Start untuk Rsbuild (`@tanstack/react-start/plugin/rsbuild`):

```ts
import { defineConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'
import { tanstackStart } from '@tanstack/react-start/plugin/rsbuild'

export default defineConfig({
  plugins: [
    pluginReact(),
    tanstackStart(),
  ],
})
```

#### `package.json` (Scripts & Package Manager Guard)
Wajib mengunci package manager ke `pnpm` menggunakan field `packageManager` dan `engines`:

```json
{
  "name": "taskflow-api",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.0.0",
  "engines": {
    "node": ">=20.19.0",
    "pnpm": ">=9.0.0"
  },
  "scripts": {
    "dev": "rsbuild dev",
    "build": "rsbuild build",
    "preview": "rsbuild preview",
    "typecheck": "tsc --noEmit",
    "lint": "biome check .",
    "lint:fix": "biome check --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:seed": "tsx src/server/db/seed.ts"
  }
}
```

> **Catatan `pnpm`:** Jalankan `corepack enable` pada mesin pengembangan dan CI agar versi `pnpm` selalu konsisten dengan field `packageManager`. Jangan mencampur `npm` atau `yarn` (tidak boleh ada `package-lock.json` atau `yarn.lock`).

---

## 4. Struktur Direktori Proyek

Struktur direktori mengikuti konvensi file-based routing **TanStack Router / TanStack Start** dengan pemisahan tegas antara *HTTP transport layer* (`src/routes/api/`) dan *business/data layer* (`src/server/`).

> **Catatan Penting Penamaan Route TanStack Router:**
> - Segmen dinamis menggunakan prefiks `$` (contoh: `$workspaceId`, `$taskId`).
> - Splat/catch-all route menggunakan `$.ts` (contoh: `src/routes/api/auth/$.ts` untuk menangani seluruh sub-path `/api/auth/*`).
> - Karakter titik literal `.` dalam URL **wajib** di-escape menggunakan tanda kurung siku `[.]` (contoh: `src/routes/api/openapi[.]json.ts` menghasilkan URL `/api/openapi.json`), karena titik tanpa kurung siku dianggap pemisah segmen path oleh TanStack Router.

```text
capstone/
├── PRD.md
├── package.json
├── pnpm-lock.yaml
├── rsbuild.config.ts
├── tsconfig.json
├── biome.json
├── drizzle.config.ts
├── vitest.config.ts
├── .env.example
├── docker-compose.yml                      # PostgreSQL 16 lokal untuk dev & integration test
├── drizzle/                                # File migrasi SQL yang dihasilkan drizzle-kit
└── src/
    ├── router.tsx                          # Inisialisasi TanStack Router
    ├── routeTree.gen.ts                    # Auto-generated oleh TanStack Start plugin (jangan edit manual)
    ├── routes/
    │   ├── __root.tsx                      # Root route minimal TanStack Start
    │   └── api/
    │       ├── health.ts                   # GET /api/health
    │       ├── openapi[.]json.ts           # GET /api/openapi.json
    │       ├── docs.ts                     # GET /api/docs (Scalar / Swagger UI)
    │       ├── auth/
    │       │   └── $.ts                    # GET, POST /api/auth/* (Better Auth handler)
    │       └── v1/
    │           ├── users/
    │           │   └── me.ts               # GET, PATCH /api/v1/users/me
    │           ├── workspaces/
    │           │   ├── index.ts            # GET, POST /api/v1/workspaces
    │           │   └── $workspaceId/
    │           │       ├── index.ts        # GET, PATCH, DELETE /api/v1/workspaces/:workspaceId
    │           │       ├── projects.ts     # GET, POST /api/v1/workspaces/:workspaceId/projects
    │           │       ├── labels.ts       # GET, POST /api/v1/workspaces/:workspaceId/labels
    │           │       ├── activities.ts   # GET /api/v1/workspaces/:workspaceId/activities
    │           │       └── members/
    │           │           ├── index.ts    # GET, POST /api/v1/workspaces/:workspaceId/members
    │           │           └── $memberId.ts # PATCH, DELETE /api/v1/workspaces/:workspaceId/members/:memberId
    │           ├── projects/
    │           │   └── $projectId/
    │           │       ├── index.ts        # GET, PATCH, DELETE /api/v1/projects/:projectId
    │           │       └── tasks.ts        # GET, POST /api/v1/projects/:projectId/tasks
    │           ├── tasks/
    │           │   └── $taskId/
    │           │       ├── index.ts        # GET, PATCH, DELETE /api/v1/tasks/:taskId
    │           │       ├── comments.ts     # GET, POST /api/v1/tasks/:taskId/comments
    │           │       └── labels/
    │           │           └── $labelId.ts # POST, DELETE /api/v1/tasks/:taskId/labels/:labelId
    │           ├── labels/
    │           │   └── $labelId.ts         # PATCH, DELETE /api/v1/labels/:labelId
    │           └── comments/
    │               └── $commentId.ts       # PATCH, DELETE /api/v1/comments/:commentId
    ├── server/
    │   ├── auth/
    │   │   └── auth.ts                     # Konfigurasi Better Auth (drizzleAdapter, bearer, jwt)
    │   ├── db/
    │   │   ├── index.ts                    # Koneksi PostgreSQL pool & instance Drizzle
    │   │   ├── schema/
    │   │   │   ├── index.ts                # Re-export semua tabel & relasi
    │   │   │   ├── auth.ts                 # users, sessions, accounts, verifications
    │   │   │   ├── workspaces.ts           # workspaces, workspace_members
    │   │   │   ├── projects.ts             # projects
    │   │   │   ├── tasks.ts                # tasks, labels, task_labels, task_comments
    │   │   │   └── activities.ts           # activity_logs
    │   │   └── seed.ts                     # Seed data awal untuk development
    │   ├── middleware/
    │   │   ├── request-context.ts          # Request ID, structured logging, timing, error catcher
    │   │   ├── cors.ts                     # Strict CORS & security headers
    │   │   ├── rate-limit.ts               # Rate limiter (auth vs general endpoints)
    │   │   └── auth.ts                     # Verifikasi Better Auth session / Bearer token
    │   ├── schemas/                        # Zod DTOs + OpenAPI metadata
    │   │   ├── common.ts                   # Pagination, UUID, ErrorEnvelope, Meta
    │   │   ├── auth.ts
    │   │   ├── workspaces.ts
    │   │   ├── projects.ts
    │   │   ├── tasks.ts
    │   │   ├── labels.ts
    │   │   └── comments.ts
    │   ├── services/                       # Business logic, RBAC enforcement, transactions
    │   │   ├── rbac.service.ts
    │   │   ├── workspace.service.ts
    │   │   ├── project.service.ts
    │   │   ├── task.service.ts
    │   │   ├── label.service.ts
    │   │   ├── comment.service.ts
    │   │   └── activity.service.ts
    │   ├── openapi/
    │   │   └── registry.ts                 # Registrasi semua endpoint & generator OpenAPI 3.1.0
    │   └── lib/
    │       ├── env.ts                      # Validasi environment variables saat startup (Zod)
    │       ├── errors.ts                   # AppError hierarchy (BadRequest, Unauthorized, Forbidden, NotFound, Conflict)
    │       ├── response.ts                 # Helper ok(), created(), noContent(), fail()
    │       ├── pagination.ts               # Kalkulasi limit, offset, meta pagination
    │       └── logger.ts                   # Instance Pino logger
    └── tests/
        ├── unit/                           # Unit tests (schemas, RBAC, helpers)
        └── integration/                    # Integration tests per modul API + PostgreSQL test DB
```

---

## 5. Model Data & Skema Database (PostgreSQL + Drizzle ORM)

### 5.1 Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ workspace_members : joins
    users ||--o{ workspaces : owns
    workspaces ||--o{ workspace_members : contains
    workspaces ||--o{ projects : contains
    workspaces ||--o{ labels : defines
    workspaces ||--o{ activity_logs : records
    projects ||--o{ tasks : contains
    users ||--o{ tasks : reports
    users ||--o{ tasks : assigned_to
    tasks ||--o{ task_labels : tagged_with
    labels ||--o{ task_labels : applied_to
    tasks ||--o{ task_comments : has
    users ||--o{ task_comments : authors
    users ||--o{ activity_logs : performs

    users {
        text id PK
        text name
        text email UK
        boolean email_verified
        text image
        timestamptz created_at
        timestamptz updated_at
    }

    workspaces {
        uuid id PK
        text name
        text slug UK
        text description
        text owner_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    workspace_members {
        uuid id PK
        uuid workspace_id FK
        text user_id FK
        workspace_role role
        timestamptz joined_at
    }

    projects {
        uuid id PK
        uuid workspace_id FK
        varchar key
        text name
        text description
        project_status status
        integer task_counter
        text created_by FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    tasks {
        uuid id PK
        uuid project_id FK
        integer task_number
        text title
        text description
        task_status status
        task_priority priority
        text assignee_id FK
        text reporter_id FK
        timestamptz due_date
        integer position
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    labels {
        uuid id PK
        uuid workspace_id FK
        text name
        varchar color
        timestamptz created_at
    }

    task_labels {
        uuid task_id FK
        uuid label_id FK
    }

    task_comments {
        uuid id PK
        uuid task_id FK
        text author_id FK
        text content
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    activity_logs {
        uuid id PK
        uuid workspace_id FK
        text actor_id FK
        text entity_type
        text entity_id
        text action
        jsonb metadata
        timestamptz created_at
    }
```

### 5.2 Enum PostgreSQL
- `workspace_role`: `'owner' | 'admin' | 'member' | 'viewer'`
- `project_status`: `'active' | 'completed' | 'archived'`
- `task_status`: `'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled'`
- `task_priority`: `'low' | 'medium' | 'high' | 'urgent'`

### 5.3 Spesifikasi Tabel, Constraint, & Indeks

1. **Tabel Autentikasi Better Auth (`users`, `sessions`, `accounts`, `verifications`)**
   - Menggunakan tipe `id: text` standar Better Auth agar 100% kompatibel dengan `drizzleAdapter(db, { provider: 'pg' })`.
   - `users.email` memiliki `UNIQUE` index (disimpan lowercase).

2. **`workspaces`**
   - `id`: `uuid` PK (`defaultRandom()`).
   - `slug`: `text` NOT NULL, format `^[a-z0-9-]+$` (3–60 karakter).
   - **Partial Unique Index**: `UNIQUE (slug) WHERE deleted_at IS NULL` sehingga slug workspace yang telah di-soft-delete dapat digunakan kembali.
   - `owner_id`: `text` FK -> `users.id` (`ON DELETE RESTRICT`).

3. **`workspace_members`**
   - `UNIQUE (workspace_id, user_id)` untuk mencegah duplikasi keanggotaan.
   - Indeks tambahan pada `(user_id, workspace_id)` untuk mempercepat query daftar workspace milik user.
   - **Invariant Bisnis**: Setiap workspace aktif wajib memiliki minimal **1** anggota berstatus `owner`.

4. **`projects`**
   - `key`: `varchar(10)` NOT NULL, huruf kapital & angka (`^[A-Z][A-Z0-9]{1,9}$`), misal `TF`, `API`.
   - **Partial Unique Index**: `UNIQUE (workspace_id, key) WHERE deleted_at IS NULL`.
   - `task_counter`: `integer` NOT NULL DEFAULT `0`. Diinkremen secara atomik di dalam transaksi database (`UPDATE projects SET task_counter = task_counter + 1 WHERE id = $1 RETURNING task_counter`) setiap kali task baru dibuat untuk menghasilkan `task_number` unik per proyek (contoh kode tampilan: `TF-1`, `TF-2`) tanpa *race condition*.

5. **`tasks`**
   - `UNIQUE (project_id, task_number)`.
   - `position`: `integer` NOT NULL DEFAULT `0` untuk pengurutan kolom Kanban (`status`).
   - Indeks performa:
     - `(project_id, status, position) WHERE deleted_at IS NULL`
     - `(project_id, assignee_id) WHERE deleted_at IS NULL`
     - `(project_id, priority, due_date) WHERE deleted_at IS NULL`
   - **Invariant Bisnis**: Jika `assignee_id` diisi, user tersebut **wajib** merupakan anggota aktif dari workspace pemilik proyek tersebut.

6. **`labels` & `task_labels`**
   - `labels`: `UNIQUE (workspace_id, lower(name))`, `color` format hex `#RRGGBB`.
   - `task_labels`: Composite PK `(task_id, label_id)` dengan `ON DELETE CASCADE`.
   - **Invariant Bisnis**: Label yang dipasang ke task wajib berasal dari workspace yang sama dengan proyek task tersebut.

7. **`task_comments`**
   - `content`: `text` NOT NULL (1–5.000 karakter).
   - Indeks `(task_id, created_at) WHERE deleted_at IS NULL`.

8. **`activity_logs`**
   - Append-only audit log (`entity_type`: `'workspace' | 'member' | 'project' | 'task' | 'comment'`).
   - Indeks `(workspace_id, created_at DESC)` untuk feed aktivitas terpaginasi.

---

## 6. Standar & Kontrak Desain REST API

### 6.1 Base URL & Versioning
- Seluruh endpoint domain menggunakan prefiks versi eksplisit: `/api/v1/...`.
- Endpoint infrastruktur & autentikasi:
  - `/api/health`
  - `/api/openapi.json`
  - `/api/docs`
  - `/api/auth/*`

### 6.2 Format Response Standar (Envelope)

#### A. Single Resource (`200 OK` / `201 Created`)
```json
{
  "data": {
    "id": "0194f1a2-7c4e-7b80-9a11-3d2e8a1b4f90",
    "name": "Engineering Core",
    "slug": "engineering-core",
    "createdAt": "2026-12-23T06:00:00.000Z"
  },
  "meta": {
    "requestId": "req_01JFX9Q8A7B2C3D4"
  }
}
```

#### B. Collection dengan Pagination (`200 OK`)
```json
{
  "data": [
    { "id": "...", "title": "Setup Rsbuild config" }
  ],
  "meta": {
    "requestId": "req_01JFX9Q8A7B2C3D4",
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

#### C. Error Response (`4xx` / `5xx`)
Seluruh error dikembalikan dalam struktur JSON seragam (tidak pernah mengembalikan HTML error page atau stack trace pada production):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid",
    "details": [
      {
        "field": "priority",
        "message": "Invalid enum value. Expected 'low' | 'medium' | 'high' | 'urgent'"
      }
    ],
    "requestId": "req_01JFX9Q8A7B2C3D4"
  }
}
```

### 6.3 Pemetaan Kode Status HTTP & Kode Error Aplikasi

| HTTP Status | Error Code | Kondisi Penggunaan |
| :--- | :--- | :--- |
| `200 OK` | — | Berhasil mengambil atau memperbarui resource. |
| `201 Created` | — | Berhasil membuat resource baru (sertakan header `Location` bila relevan). |
| `204 No Content` | — | Berhasil menghapus resource (body kosong). |
| `400 Bad Request` | `INVALID_JSON` / `BAD_REQUEST` | Body bukan JSON valid atau sintaks permintaan rusak. |
| `401 Unauthorized` | `UNAUTHORIZED` | Token/session tidak ada, tidak valid, atau kedaluwarsa. |
| `403 Forbidden` | `FORBIDDEN` | Terautentikasi, namun tidak memiliki hak akses (RBAC) atau bukan anggota workspace. |
| `404 Not Found` | `NOT_FOUND` | Resource tidak ditemukan atau sudah di-soft-delete. |
| `409 Conflict` | `CONFLICT` | Pelanggaran keunikan (slug workspace, project key, member duplikat, atau business invariant seperti menghapus last owner). |
| `422 Unprocessable Entity` | `VALIDATION_ERROR` | JSON valid tetapi gagal validasi skema Zod (field/query/params). |
| `429 Too Many Requests` | `RATE_LIMITED` | Melebihi batas rate limit (sertakan header `Retry-After`). |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Kegagalan tak terduga pada server/database (detail hanya dicatat di log server). |

### 6.4 Konvensi Query Parameters (Pagination, Sorting, Filtering)
- **Pagination**: `?page=1&limit=20` (default `page=1`, `limit=20`, maksimum `limit=100`).
- **Sorting**: `?sort=-createdAt` (prefiks `-` untuk `DESC`, tanpa prefiks untuk `ASC`; hanya field yang ada di allowlist per endpoint yang diizinkan untuk mencegah error/SQL injection).
- **Search**: `?q=kata_kunci` (pencarian case-insensitive `ILIKE` pada field teks utama seperti `name`/`title`/`description`).
- **Date Format**: Seluruh timestamp menggunakan **ISO-8601 UTC** (`YYYY-MM-DDTHH:mm:ss.sssZ`).

---

## 7. Spesifikasi Fungsional & Daftar Lengkap Endpoint

### 7.1 Matriks Hak Akses RBAC per Workspace

| Operasi / Resource | `owner` | `admin` | `member` | `viewer` |
| :--- | :---: | :---: | :---: | :---: |
| Lihat Workspace, Members, Projects, Tasks, Labels, Comments, Activities | ✅ | ✅ | ✅ | ✅ |
| Update Workspace (`PATCH`) | ✅ | ✅ | ❌ | ❌ |
| Hapus Workspace (`DELETE`) | ✅ | ❌ | ❌ | ❌ |
| Tambah / Ubah Role / Hapus Member | ✅ | ✅ *(non-owner)* | ❌ | ❌ |
| Keluar dari Workspace sendiri (`DELETE /members/me` atau self-id) | ✅ *(jika ada owner lain)* | ✅ | ✅ | ✅ |
| Buat Project (`POST`) | ✅ | ✅ | ✅ | ❌ |
| Update / Hapus Project (`PATCH`, `DELETE`) | ✅ | ✅ | ❌ | ❌ |
| Buat / Update / Hapus Label | ✅ | ✅ | ✅ *(buat saja)* | ❌ |
| Buat / Update Task | ✅ | ✅ | ✅ | ❌ |
| Hapus Task | ✅ | ✅ | ✅ *(reporter saja)* | ❌ |
| Buat Comment | ✅ | ✅ | ✅ | ❌ |
| Edit / Hapus Comment | ✅ *(hapus)* / Author *(edit)* | ✅ *(hapus)* / Author *(edit)* | Author saja | ❌ |

---

### 7.2 Daftar Endpoint REST API

#### A. Sistem & Dokumentasi OpenAPI (Publik)
| Method | Endpoint | Deskripsi | Status Sukses |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Cek status aplikasi (`uptime`, `timestamp`) dan konektivitas PostgreSQL (`SELECT 1`). Mengembalikan `503` jika DB down. | `200` / `503` |
| `GET` | `/api/openapi.json` | Menghasilkan dokumen spesifikasi **OpenAPI 3.1.0** dalam format JSON secara dinamis dari registry Zod. | `200` |
| `GET` | `/api/docs` | Menyajikan antarmuka dokumentasi API interaktif (**Scalar API Reference** / Swagger UI) yang membaca `/api/openapi.json`. | `200` |

#### B. Autentikasi & Profil Pengguna
Handler `/api/auth/*` didelegasikan langsung ke `auth.handler(request)` milik **Better Auth** dengan dukungan Cookie Session dan plugin `bearer()` + `jwt()`.

| Method | Endpoint | Auth | Deskripsi | Status Sukses |
| :--- | :--- | :---: | :--- | :--- |
| `POST` | `/api/auth/sign-up/email` | Publik | Registrasi akun baru (`name`, `email`, `password` min 8 karakter). | `200` / `201` |
| `POST` | `/api/auth/sign-in/email` | Publik | Login dan mengembalikan session cookie serta header `set-auth-token` untuk Bearer client. | `200` |
| `POST` | `/api/auth/sign-out` | Auth | Mengakhiri sesi aktif dan mencabut token sesi. | `200` |
| `GET` | `/api/auth/get-session` | Auth | Mengambil data user dan metadata sesi aktif. | `200` |
| `GET` | `/api/auth/token` | Auth | Mendapatkan JWT bertanda tangan (untuk layanan/client stateless). | `200` |
| `GET` | `/api/v1/users/me` | Auth | Mengambil profil pengguna yang sedang login beserta jumlah workspace yang diikuti. | `200` |
| `PATCH` | `/api/v1/users/me` | Auth | Memperbarui profil (`name`, `image`). | `200` |

#### C. Workspaces & Members (`/api/v1/workspaces`)
| Method | Endpoint | Role Minimal | Deskripsi | Status Sukses |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/v1/workspaces` | Auth | Daftar workspace aktif tempat user menjadi anggota (`?page&limit&q&sort`). | `200` |
| `POST` | `/api/v1/workspaces` | Auth | Membuat workspace baru (`name`, `slug`, `description?`). Dalam satu transaksi DB, otomatis menambahkan pembuat sebagai `owner` di `workspace_members`. | `201` |
| `GET` | `/api/v1/workspaces/:workspaceId` | `viewer` | Detail workspace termasuk ringkasan jumlah member & proyek. | `200` |
| `PATCH` | `/api/v1/workspaces/:workspaceId` | `admin` | Memperbarui `name`, `slug`, atau `description`. | `200` |
| `DELETE` | `/api/v1/workspaces/:workspaceId` | `owner` | Soft delete workspace (`deleted_at = NOW()`). | `204` |
| `GET` | `/api/v1/workspaces/:workspaceId/members` | `viewer` | Daftar anggota workspace beserta role dan profil dasar (`?role&q&page&limit`). | `200` |
| `POST` | `/api/v1/workspaces/:workspaceId/members` | `admin` | Menambahkan user terdaftar (berdasarkan `email` atau `userId`) ke workspace dengan `role`. Admin tidak dapat menetapkan role `owner`. | `201` |
| `PATCH` | `/api/v1/workspaces/:workspaceId/members/:memberId` | `admin` | Mengubah role anggota. Menolak (`409`) jika menurunkan `owner` terakhir. | `200` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/members/:memberId` | `admin` / Self | Menghapus anggota dari workspace. Menolak (`409`) jika menghapus `owner` terakhir. | `204` |

#### D. Projects (`/api/v1/workspaces/:workspaceId/projects` & `/api/v1/projects/:projectId`)
| Method | Endpoint | Role Minimal | Deskripsi | Status Sukses |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/v1/workspaces/:workspaceId/projects` | `viewer` | Daftar proyek dalam workspace (`?status&q&sort&page&limit`). | `200` |
| `POST` | `/api/v1/workspaces/:workspaceId/projects` | `member` | Membuat proyek baru (`name`, `key`, `description?`). | `201` |
| `GET` | `/api/v1/projects/:projectId` | `viewer` | Detail proyek beserta agregasi jumlah task per status. | `200` |
| `PATCH` | `/api/v1/projects/:projectId` | `admin` | Memperbarui `name`, `description`, atau `status` (`active`/`completed`/`archived`). | `200` |
| `DELETE` | `/api/v1/projects/:projectId` | `admin` | Soft delete proyek. | `204` |

#### E. Tasks (`/api/v1/projects/:projectId/tasks` & `/api/v1/tasks/:taskId`)
| Method | Endpoint | Role Minimal | Deskripsi | Status Sukses |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/v1/projects/:projectId/tasks` | `viewer` | Daftar task dalam proyek. Mendukung filter: `status`, `priority`, `assigneeId`, `labelId`, `dueBefore`, `dueAfter`, `q`, `sort` (`position`, `createdAt`, `dueDate`, `priority`), `page`, `limit`. | `200` |
| `POST` | `/api/v1/projects/:projectId/tasks` | `member` | Membuat task baru (`title`, `description?`, `status?`, `priority?`, `assigneeId?`, `dueDate?`, `position?`, `labelIds?`). Otomatis menghasilkan `taskNumber` atomik dan mencatat `activity_logs`. | `201` |
| `GET` | `/api/v1/tasks/:taskId` | `viewer` | Detail lengkap task termasuk daftar `labels`, info `assignee`, `reporter`, dan jumlah komentar. | `200` |
| `PATCH` | `/api/v1/tasks/:taskId` | `member` | Memperbarui field task (partial update), perpindahan kolom `status`/`position`, atau penugasan `assigneeId`. Mencatat diff perubahan ke `activity_logs`. | `200` |
| `DELETE` | `/api/v1/tasks/:taskId` | `admin` / Reporter | Soft delete task dan mencatat ke `activity_logs`. | `204` |

#### F. Labels, Comments, & Activity Logs
| Method | Endpoint | Role Minimal | Deskripsi | Status Sukses |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/v1/workspaces/:workspaceId/labels` | `viewer` | Daftar label di dalam workspace. | `200` |
| `POST` | `/api/v1/workspaces/:workspaceId/labels` | `member` | Membuat label baru (`name`, `color` hex `#RRGGBB`). | `201` |
| `PATCH` | `/api/v1/labels/:labelId` | `admin` | Memperbarui nama/warna label. | `200` |
| `DELETE` | `/api/v1/labels/:labelId` | `admin` | Menghapus label beserta relasinya di `task_labels`. | `204` |
| `POST` | `/api/v1/tasks/:taskId/labels/:labelId` | `member` | Menempelkan label ke task (idempotent: jika sudah terpasang tetap mengembalikan `200`). | `200` / `201` |
| `DELETE` | `/api/v1/tasks/:taskId/labels/:labelId` | `member` | Melepas label dari task. | `204` |
| `GET` | `/api/v1/tasks/:taskId/comments` | `viewer` | Daftar komentar pada task terurut kronologis (`?page&limit`). | `200` |
| `POST` | `/api/v1/tasks/:taskId/comments` | `member` | Menambahkan komentar pada task (`content`). | `201` |
| `PATCH` | `/api/v1/comments/:commentId` | Author | Mengedit isi komentar milik sendiri. | `200` |
| `DELETE` | `/api/v1/comments/:commentId` | Author / `admin` | Soft delete komentar. | `204` |
| `GET` | `/api/v1/workspaces/:workspaceId/activities` | `viewer` | Riwayat aktivitas audit workspace (`?entityType&actorId&page&limit`). | `200` |

---

### 7.3 Pola Implementasi Referensi (TanStack Start Server Routes)

Seluruh route API **wajib** mengikuti pola resmi TanStack Start (`createFileRoute` + `server.middleware` + `server.handlers`):

```ts
// src/routes/api/v1/workspaces/$workspaceId/index.ts
import { createFileRoute } from '@tanstack/react-router'
import { authMiddleware } from '@/server/middleware/auth'
import { requestContextMiddleware } from '@/server/middleware/request-context'
import { updateWorkspaceSchema, workspaceIdParamSchema } from '@/server/schemas/workspaces'
import { workspaceService } from '@/server/services/workspace.service'
import { noContent, ok } from '@/server/lib/response'

export const Route = createFileRoute('/api/v1/workspaces/$workspaceId/')({
  server: {
    middleware: [requestContextMiddleware, authMiddleware],
    handlers: {
      GET: async ({ params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const workspace = await workspaceService.getById(workspaceId, context.user.id)
        return ok(workspace, context.requestId)
      },
      PATCH: async ({ request, params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        const body = updateWorkspaceSchema.parse(await request.json())
        const updated = await workspaceService.update(workspaceId, context.user.id, body)
        return ok(updated, context.requestId)
      },
      DELETE: async ({ params, context }) => {
        const { workspaceId } = workspaceIdParamSchema.parse(params)
        await workspaceService.softDelete(workspaceId, context.user.id)
        return noContent(context.requestId)
      },
    },
  },
})
```

```ts
// src/routes/api/auth/$.ts
import { createFileRoute } from '@tanstack/react-router'
import { auth } from '@/server/auth/auth'

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: ({ request }) => auth.handler(request),
    },
  },
})
```

---

## 8. Kebutuhan Non-Fungsional (NFRs), Keamanan, & Operasional

### 8.1 Keamanan (Security Requirements)
1. **Autentikasi & Password**: Password di-hash menggunakan `scrypt` bawaan Better Auth; panjang minimal 8 karakter; tidak pernah mengembalikan `passwordHash` atau token internal di payload/log.
2. **Proteksi IDOR & Multi-Tenancy**: Pada route langsung seperti `/api/v1/projects/:projectId` atau `/api/v1/tasks/:taskId`, service layer **wajib** menelusuri `workspace_id` induk dan memverifikasi keanggotaan `context.user.id` sebelum mengembalikan atau mengubah data.
3. **Validasi Ketat & Anti Mass-Assignment**: Semua input (`params`, `query`, `body`) divalidasi melalui Zod `.strict()` atau explicit schema picking sebelum masuk ke Drizzle ORM.
4. **SQL Injection Prevention**: 100% query melalui Drizzle ORM *parameterized queries*; dilarang menyusun raw SQL string dengan interpolasi input pengguna.
5. **Rate Limiting**:
   - Endpoint `/api/auth/*`: maks `10 requests / menit / IP`.
   - Endpoint `/api/v1/*`: maks `120 requests / menit / user (atau IP)`.
   - Menyertakan header standar `X-RateLimit-Limit`, `X-RateLimit-Remaining`, dan `Retry-After` saat status `429`.
6. **CORS & Security Headers**:
   - Allowlist origin dikontrol via `CORS_ALLOWED_ORIGINS` (tidak boleh wildcard `*` bila `credentials: true`).
   - Header keamanan wajib pada semua response: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, serta `Strict-Transport-Security` di production.

### 8.2 Observability & Error Handling
- Setiap request menerima atau meneruskan header `X-Request-Id` (UUIDv4 bila tidak dikirim client) dan mengembalikannya di response header maupun field `meta.requestId` / `error.requestId`.
- `requestContextMiddleware` membungkus `await next()` dengan `try/catch` terpusat untuk memetakan `ZodError` (`422`), `SyntaxError` JSON (`400`), `AppError` (`4xx`), dan PostgreSQL unique violation (`23505` -> `409`) secara deterministik.
- Log akses terstruktur (JSON via `pino`) mencatat: `requestId`, `method`, `path`, `status`, `durationMs`, `userId` (jika terautentikasi). Field sensitif (`authorization`, `cookie`, `password`) **wajib** di-redact.

### 8.3 Kontrak Environment Variables (`.env.example`)
Validasi fail-fast saat startup menggunakan Zod (`src/server/lib/env.ts`):

| Variabel | Wajib | Contoh Nilai | Keterangan |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Ya | `development` / `test` / `production` | Mode lingkungan aplikasi. |
| `PORT` | Tidak | `3000` | Port server HTTP (default `3000`). |
| `DATABASE_URL` | Ya | `postgres://postgres:postgres@localhost:5432/taskflow` | Connection string PostgreSQL utama. |
| `TEST_DATABASE_URL` | Test | `postgres://postgres:postgres@localhost:5432/taskflow_test` | Database terisolasi untuk integration test. |
| `BETTER_AUTH_SECRET` | Ya | `<min-32-char-random-secret>` | Kunci enkripsi & signing Better Auth (min 32 karakter). |
| `BETTER_AUTH_URL` | Ya | `http://localhost:3000` | Base URL aplikasi untuk callback/issuer token. |
| `CORS_ALLOWED_ORIGINS` | Ya | `http://localhost:3000,http://localhost:5173` | Daftar origin yang diizinkan (dipisah koma). |
| `LOG_LEVEL` | Tidak | `info` | Level log Pino (`debug`, `info`, `warn`, `error`). |

---

## 9. Strategi Pengujian & Kriteria Penerimaan (QA & DoD)

### 9.1 Strategi Pengujian (Vitest)
1. **Unit Tests (`src/tests/unit/`)**:
   - Validasi seluruh Zod schema (kasus valid, field kosong, tipe salah, batas panjang, enum ilegal).
   - Matriks izin `rbac.service.ts` untuk setiap kombinasi peran (`owner`, `admin`, `member`, `viewer`).
   - Helper pagination, error mapper (`ZodError` -> `422`, Postgres `23505` -> `409`), dan response envelope.
2. **Integration Tests (`src/tests/integration/`)**:
   - Berjalan terhadap database PostgreSQL terisolasi (`TEST_DATABASE_URL`) dengan migrasi Drizzle otomatis dan pembersihan tabel antar test suite.
   - Mencakup skenario end-to-end:
     - Register -> Login -> Akses `/api/v1/users/me` dengan `Authorization: Bearer <token>`.
     - Pembuatan Workspace -> Tambah Member -> Uji penolakan akses (`403`) untuk role `viewer` saat membuat task & penolakan lintas workspace (IDOR test).
     - Pembuatan Project & Task -> Uji `taskNumber` inkremental atomik, filtering (`status`, `priority`, `q`), sorting, pagination, serta soft delete (`404` setelah dihapus).
     - Uji penolakan (`409`) saat mencoba menghapus/menurunkan `owner` terakhir.
3. **OpenAPI Contract Check**:
   - Memverifikasi `/api/openapi.json` valid terhadap spesifikasi OpenAPI 3.1.0 dan memuat seluruh endpoint `/api/v1/*`.

### 9.2 Verification Gate (Definition of Done)
Setiap fase/PR dianggap selesai **hanya jika** seluruh perintah berikut lulus dengan exit code `0`:

```bash
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

---

## 10. Roadmap Implementasi Bertahap (Phased Delivery)

| Fase | Fokus Utama | Deliverables & Bukti Verifikasi |
| :--- | :--- | :--- |
| **Fase 1: Foundation** | Scaffolding TanStack Start + Rsbuild + `pnpm`, konfigurasi TypeScript/Biome, validasi `env.ts`, error handler, response helpers, logger. | `pnpm dev` & `pnpm build` sukses; `GET /api/health` mengembalikan `200 OK` dengan status koneksi PostgreSQL. |
| **Fase 2: Database & Auth** | Skema Drizzle PostgreSQL lengkap, migrasi awal, `docker-compose.yml`, Better Auth (`/api/auth/*`) dengan `bearer` + `jwt`, `authMiddleware`, serta `/api/v1/users/me`. | Registrasi, login, session, dan Bearer token berfungsi dan lulus integration test. |
| **Fase 3: Workspaces & Projects** | Implementasi CRUD Workspaces, Workspace Members, RBAC service, dan CRUD Projects + soft delete. | Semua skenario RBAC, last-owner protection, dan anti-IDOR lulus integration test. |
| **Fase 4: Tasks, Labels, Comments & Audit** | Implementasi Tasks (dengan `task_counter` atomik, filter, sort, pagination), Labels, Comments, dan `activity_logs`. | Seluruh endpoint domain lengkap beserta unit & integration tests lulus. |
| **Fase 5: OpenAPI Docs & Hardening** | Integrasi `@asteasolutions/zod-to-openapi` (`/api/openapi.json`), Scalar/Swagger UI (`/api/docs`), rate limiting, security headers, seed script, dan audit performa/keamanan akhir. | OpenAPI spec valid 100%, `/api/docs` dapat dijalankan untuk *Try It Out*, dan seluruh verification gate lulus. |

---

## 11. Risiko Teknis & Mitigasi

| Risiko | Dampak | Strategi Mitigasi |
| :--- | :--- | :--- |
| **Ketidakcocokan versi `@tanstack/react-start` dan `@rsbuild/core`** | Build gagal atau HMR server route tidak terdeteksi. | Pin versi kompatibel di `package.json`, gunakan template resmi `start-basic-rsbuild` sebagai baseline, dan kunci dengan `pnpm-lock.yaml`. |
| **`routeTree.gen.ts` belum ter-generate sebelum `pnpm typecheck`** | TypeScript error pada import/path `createFileRoute` di CI. | Pastikan `rsbuild build` atau generator route dijalankan sebelum/bersamaan dengan `tsc --noEmit` dalam pipeline CI. |
| **Race condition pada `task_number` per project** | Error unique constraint saat dua task dibuat bersamaan. | Gunakan update atomik `projects.task_counter = task_counter + 1 RETURNING task_counter` di dalam transaksi Drizzle `db.transaction(...)`. |
| **Celah IDOR pada route non-nested (`/api/v1/tasks/:taskId`)** | User workspace lain bisa mengakses/mengubah task jika hanya mengecek `taskId`. | Wajibkan `rbac.service.ts` selalu melakukan JOIN ke `projects` dan `workspace_members` berdasarkan `context.user.id` pada setiap operasi. |
| **Kebocoran data soft-deleted pada query atau constraint unik** | Data terhapus muncul di list atau memblokir pembuatan slug/key baru. | Terapkan filter `isNull(table.deletedAt)` secara konsisten di repository/service serta gunakan PostgreSQL Partial Unique Index (`WHERE deleted_at IS NULL`). |
| **Schema drift antara validasi kode dan dokumentasi OpenAPI** | Dokumentasi `/api/docs` tidak sesuai dengan behavior API asli. | Gunakan satu sumber kebenaran: semua DTO ditulis sekali dengan Zod dan didaftarkan langsung ke `zod-to-openapi` registry. |
