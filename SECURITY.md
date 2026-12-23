# Security Policy

**Igneous Labs** takes the security of **TaskFlow API** seriously. We appreciate responsible disclosure from the security community to help keep this project and its users safe.

---

## Supported Versions

Only the latest release line receives security patches and dependency updates:

| Version | Supported |
| :--- | :---: |
| `1.0.x` | Yes |
| `< 1.0.0` | No |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, pull requests, or discussions.**

Instead, report vulnerabilities privately through GitHub Security Advisories:

- **GitHub Private Vulnerability Reporting:** https://github.com/igneoushq/capstone/security/advisories/new

To help us reproduce and resolve the issue quickly, please include:

1. **Description & Impact** — The vulnerability class (e.g., IDOR, privilege escalation, auth bypass, SQL/XSS injection) and its potential impact.
2. **Affected Endpoint or Component** — Exact route path, HTTP method, file path, or dependency involved.
3. **Steps to Reproduce** — Clear step-by-step instructions, `curl` commands, or a minimal proof of concept.
4. **Environment Details** — Relevant runtime configuration (Node.js version, deployment mode, etc.).
5. **Suggested Remediation** *(optional)* — Any patch ideas or mitigations you recommend.

### Response Process

- **Acknowledgement:** Within **48 hours** of receiving your report.
- **Triage & Assessment:** Within **5 business days**, we will confirm whether the issue is reproducible and assign severity.
- **Remediation & Disclosure:** We will work on a fix privately and coordinate public disclosure once a patch is available.

---

## Built-In Security Controls

TaskFlow API implements defense-in-depth controls across the request lifecycle:

- **Authentication & Credentials (`src/server/auth/auth.ts`)** — Powered by Better Auth using `scrypt` password hashing, HTTP-only session cookies, Bearer token support, and signed JWTs. `BETTER_AUTH_SECRET` is validated at startup (`>= 32` characters) via `src/server/lib/env.ts`.
- **Multi-Tenant Isolation & RBAC (`src/server/services/rbac.service.ts`)** — All `/api/v1/*` operations verify workspace membership and 4-tier role permissions (`owner`, `admin`, `member`, `viewer`) in the service layer. Direct resource routes (`/projects/:projectId`, `/tasks/:taskId`, `/labels/:labelId`, `/comments/:commentId`) resolve their parent workspace before reading or mutating data to prevent cross-tenant IDOR, and workspaces are protected against removing or demoting their last `owner`.
- **Strict Input Validation & Parameterized Queries (`src/server/schemas/`, `src/server/db/`)** — All path params, query parameters, and JSON bodies are validated with strict Zod v4 schemas (`.strict()`) before reaching Drizzle ORM parameterized queries.
- **CORS & Security Headers (`src/server/middleware/cors.ts`, `rsbuild.config.ts`)** — Enforces an explicit `CORS_ALLOWED_ORIGINS` allowlist when credentials are enabled and sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Strict-Transport-Security` (in production).
- **Rate Limiting & Log Redaction (`src/server/middleware/rate-limit.ts`, `src/server/lib/logger.ts`)** — Applies rate limits (`10 req/min` on `/api/auth/*`, `120 req/min` on `/api/v1/*`) and automatically redacts `authorization`, `cookie`, `password`, and `token` fields in Pino logs.

---

## Production Hardening Checklist

When deploying TaskFlow API to production:

1. **Set a strong `BETTER_AUTH_SECRET`** — Never use the development fallback value. Generate a unique, cryptographically random secret of at least 32 characters (e.g., `openssl rand -base64 32`).
2. **Restrict `CORS_ALLOWED_ORIGINS`** — Include only trusted production frontend origins.
3. **Enforce TLS for PostgreSQL & HTTP** — Use encrypted PostgreSQL connections and serve all traffic over HTTPS.
4. **Protect secrets** — Never commit `.env` files, database credentials, or signing keys to version control.
5. **Distributed rate limiting** — The built-in rate limiter (`src/server/middleware/rate-limit.ts`) uses in-memory buckets per process. In multi-instance or serverless deployments (such as Vercel), pair it with platform/WAF rate limiting or a shared store (e.g., Redis) for globally consistent limits.

---

## Scope

**In scope:**
- Authentication, session, Bearer token, and JWT handling in this repository
- Multi-tenant workspace isolation, RBAC enforcement, and IDOR vectors
- Input validation, injection, header/CORS misconfigurations, and sensitive data exposure in `src/`

**Out of scope:**
- Vulnerabilities requiring physical access or compromised developer machines
- Denial-of-service / volumetric load testing against hosted environments
- Third-party infrastructure or upstream vulnerabilities without an exploitable impact on this codebase
