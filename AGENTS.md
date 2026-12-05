# AGENTS.md — Dhaka Model College Institutional Management System (SMS)

Project-wide instructions for AI coding agents working in this repository. Rules below reflect the live codebase (`apps/`, `packages/`, `infra/`) and consolidated `cursor-rules-generator` guidance.

---

## 1. Project Context & Tech Stack

- **Architecture:** Nx 20 + pnpm 9 Modular Monolith (`apps/*`, `packages/*`)
- **Primary Language:** TypeScript 5.7 (`strict: true`, target `ES2022`)
- **Frontend (`apps/web`):** Next.js 15.5 (App Router), React 19, Tailwind CSS 3.4, TanStack Query 5, Lucide React
- **Backend API (`apps/api`):** NestJS 11 + Fastify 5 (`@nestjs/platform-fastify`), Swagger (`@nestjs/swagger`), Zod 3, `jose` 5 (RS256 JWKS), `ioredis`, `@aws-sdk/client-s3`, Pino logger
- **Worker Engine (`apps/worker`):** NestJS 11 standalone transactional outbox consumer (`FOR UPDATE SKIP LOCKED`), Nodemailer 10 (Gmail SMTP), PDFKit, S3/MinIO uploads
- **Database (`packages/database`):** PostgreSQL 16 (9 schemas) + Drizzle ORM 0.38 (`pg` pool)
- **Shared Contracts (`packages/shared`):** Shared TypeScript interfaces and Zod validation schemas
- **Auth & Infrastructure:** Keycloak 26 OIDC (realm `sms`), Redis 7, MinIO (S3-compatible), Prometheus (`docker-compose.yml`)
- **Testing:** Vitest 2 (`unplugin-swc`)

---

## 2. Monorepo Structure & Module Boundaries

```text
.
├── apps/
│   ├── api/                    # NestJS Fastify REST API (prefix: /api/v1, docs: /api/docs, port: 4000)
│   │   ├── src/modules/        # academic, attendance, auth, finance, leave, notice, payroll, people, search
│   │   ├── src/shared/         # audit, database, decorators, guards, interceptors, middleware, outbox, pipes, redis, s3
│   │   └── test/               # Vitest E2E institutional invariant suites (e2e-invariants.spec.ts)
│   ├── web/                    # Next.js 15 App Router UI + BFF proxy (port: 3000)
│   │   └── src/
│   │       ├── app/            # (auth)/, (dashboard)/, api/v1/[...slug]/route.ts
│   │       ├── components/     # Shared UI primitives, app-sidebar, navbar
│   │       ├── lib/            # api-client.ts, auth-context.tsx, auth.ts, sidebar-context.tsx, utils.ts
│   │       ├── services/       # Typed domain services consuming apiClient
│   │       └── slicer/         # SOLID vertical feature slices (core/, slicer-layout.tsx, domain hooks & APIs)
│   └── worker/                 # Async outbox processor daemon (port: 4001)
│       └── src/
│           ├── processors/     # beftn-dispatch, notification, payment-reconcile, payroll-compute, pdf-generation
│           └── shared/         # outbox-consumer.ts, logger.ts
├── packages/
│   ├── database/               # Drizzle schemas (9 PG schemas), migrations, db client/pool, seed.ts
│   └── shared/                 # Cross-app types & Zod DTO schemas
├── infra/                      # Docker Postgres init.sql, Keycloak realm-export.json, Grafana, Prometheus
├── docs/                       # Specifications, ADRs, checklists, runbooks
└── .agents/
    ├── rules/                  # Consolidated modular rule files (plain Markdown)
    └── skills/skill.md         # SMS change-tracking workflow & checklist rules
```

### Boundary Rules (`@nx/enforce-module-boundaries`)

- `scope:app` projects (`apps/api`, `apps/web`, `apps/worker`) may **only** import libraries with `scope:shared` (`@sms/shared`) or `scope:database` (`@sms/database`).
- `packages/database` and `packages/shared` must **not** depend on apps or each other unless explicitly allowed.
- Domain modules inside `apps/api/src/modules/*` must **not** cross-import internals across domains; share contracts through `packages/shared`, `packages/database`, or `apps/api/src/shared/`.

---

## 3. Non-Negotiable Architectural & Safety Invariants

1. **No BullMQ / Redis Job Queues:** All asynchronous work (OTP emails, receipts, payslips, ID cards, BEFTN dispatch, MFS reconciliation, payroll calculation) MUST go through the PostgreSQL `outbox.job` table (`OutboxService.publish`) and be claimed by `OutboxConsumer` via `FOR UPDATE SKIP LOCKED`.
2. **Append-Only Ledger & Audit Log:** Never write SQL or Drizzle queries that `UPDATE` or `DELETE` rows in `finance.ledger_entry` or `audit.log`. Corrections require offsetting rows with `reversalOf`.
3. **Payroll Isolation:** Payroll computation must ONLY read `APPROVED` / `LOCKED` records from `attendance.period_close` (using the `sms_payroll_reader` DB role where configured). Never query `attendance.period_event` directly from payroll.
4. **Maker-Checker Segregation:** Submitter cannot approve their own record (`createdBy !== approvedBy`) for `attendance.period_close`, `attendance` corrections, `finance` waivers, and `payroll.payroll_run`.
5. **Authentication Integrity:** Do NOT install or use `nest-keycloak-connect`. Validate tokens strictly with `JwtAuthGuard` (`jose` `createRemoteJWKSet` + `jwtVerify` against Keycloak JWKS). Never re-introduce `DEMO_PERSONAS`, `databaseStore`, `jwt-sms-access`, `demoOtp`, or hardcoded fallback UUIDs.
6. **BEFTN 128-Byte Standard:** Every generated record line (Types `1`, `5`, `6`, `8`, `9`) in Bangladesh Bank BEFTN dispatch files must be **exactly 128 ASCII characters** with amounts represented in paisa.

---

## 4. Backend Guidelines (`apps/api` & `apps/worker`)

- **Module Layout:** Keep each NestJS domain module organized into `controllers/`, `services/`, `repositories/`, and `<domain>.module.ts`.
- **Global Prefix & Envelopes:** All API routes live under `/api/v1`. `ResponseInterceptor` and `ErrorInterceptor` normalize responses (`{ success, data, meta }` and RFC-style problem details) — do not bypass them unnecessarily.
- **Database Queries:** Use Drizzle ORM parameterized query builders with `@sms/database` schemas. Wrap multi-step state + outbox writes in `db.transaction(async (tx) => ...)` passing `tx` to `OutboxService.publish(..., tx)`.
- **Security & Scoping:** Protect endpoints with `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles(...)`. Log sensitive mutations and PII reads via `AuditService.log()`.
- **Network Loopback:** In Node.js server-to-server calls (`apps/api`, `apps/worker`, Next.js server routes), prefer `127.0.0.1` over `localhost` in default fallback URLs to avoid Node 18+ IPv6 (`::1`) `ECONNREFUSED` issues.
- **Worker Resilience:** Outbox processors must be idempotent (use `idempotencyKey` on ledger/payment entries) and re-throw transient delivery errors (e.g., SMTP failures) so `OutboxConsumer` applies exponential backoff up to `maxAttempts`.

---

## 5. Frontend Guidelines (`apps/web`)

- **Three-Tier Single-Gateway API Rule:**
  - Components and slice hooks MUST call domain services (`@/services/*`) or slicer API transports (`@/slicer/*/`) routed through `apiClient<T>()` (`apps/web/src/lib/api-client.ts`).
  - `apiClient<T>()` forwards requests to the single server-side BFF proxy `/api/v1/[...slug]` (`apps/web/src/app/api/v1/[...slug]/route.ts`), attaching `X-Request-ID`, bearer tokens, and normalizing errors into `ApiError`.
  - **Zero Raw Fetch:** Never call `fetch("/api/...")` directly from UI components, contexts, or pages outside `api-client.ts` and `route.ts`.
- **SOLID Vertical Slice Layout (`apps/web/src/slicer/`):**
  - Centralize domain types (`*.types.ts`), HTTP transport classes implementing `IHttpTransport` (`*.api.ts`), and React slice hooks (`use-*-slice.ts`) under `apps/web/src/slicer/<feature>/`, re-exported via `apps/web/src/slicer/index.ts`.
  - Keep page components in `src/app/(dashboard)/*/page.tsx` thin and declarative, delegating state and mutations to slice handlers.
- **Responsive UI & Tailwind:**
  - Use `xl:grid-cols-4` (with `sm:grid-cols-2`) for 4-card KPI grids so cards do not clip when the 256px sidebar is expanded.
  - Keep `SidebarFooter` non-compressible (`shrink-0`) and preserve visible thin scrollbars for wide financial/payroll tables.
  - Use `formatBDT` from `@/lib/utils` for all currency formatting.

---

## 6. Code Style & Naming Conventions

- **Formatting:** 2-space indentation, `printWidth: 100`, semicolons, trailing commas (`.prettierrc`). Match surrounding quote style in existing files cleanly.
- **Naming:**
  - Functions, variables, methods: `camelCase`
  - Classes, React components, TypeScript interfaces/types, NestJS modules/guards: `PascalCase`
  - Constants & enum keys: `UPPER_SNAKE_CASE`
  - Files & directories: `kebab-case` (e.g., `use-staff-slice.ts`, `auth.service.ts`, `period-close.controller.ts`)
- **Async & Errors:** Use `async/await` consistently. Catch and wrap external I/O errors with contextual NestJS exceptions (`BadRequestException`, `UnauthorizedException`, `ServiceUnavailableException`) or Pino structured logging — never silently swallow failures or expose raw stack traces/secrets.
- **Validation:** Validate request payloads with Zod schemas from `@sms/shared` or explicit DTOs.

---

## 7. Testing & Verification

- **Framework:** Vitest (`apps/api/vitest.config.mts`, BDD `describe`/`it`/`expect`).
- **Required Invariants (`apps/api/test/e2e-invariants.spec.ts`):**
  1. Append-only ledger (`INSERT` allowed; `UPDATE`/`DELETE` rejected by PostgreSQL trigger/grants)
  2. Maker-checker approval segregation (period close & payroll run)
  3. Idempotent payment webhook deduplication
  4. Bangladesh Bank 128-byte BEFTN line length enforcement
- **Verification Gate:** Before claiming completion on any code change:
  - Run `pnpm build` (must succeed across `@sms/database`, `@sms/shared`, `@sms/api`, `@sms/worker`, `@sms/web`).
  - Run `pnpm --filter @sms/api test` (note: Invariant 1 requires live PostgreSQL on `127.0.0.1:5432`).
  - Write unit/integration tests for any new business logic or edge cases; never relax assertions or fake passing results.

---

## 8. Git Workflow & Change Tracking

- **Branching:** Trunk-based `main` with `feature/*`, `bugfix/*`, and `hotfix/*` branches as needed.
- **Commits:** Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs: ...`, `refactor: ...`, `test: ...`, `chore: ...`).
- **SMS Change-Tracking Checklist (`.agents/skills/skill.md`):**
  For material SMS work, always:
  1. Update `CHANGELOG.MD` under `[Unreleased]` with **UI changes**, **Features implemented** (`F-X.X`), **Verification**, and **Migrations/Config**.
  2. Update `docs/feature_checklist_by_phase.md` (`[ ]` -> `[x]`) only after meeting the Definition of Done.
  3. Keep `pnpm-lock.yaml` updated when dependencies change.

---

## 9. Security & Environment Hygiene

- **Secrets:** Never commit `.env`, API keys, SMTP App Passwords, or private credentials. Keep `.env.example` synchronized when introducing new environment variables.
- **Least-Privilege DB Roles:** Respect the 4 PostgreSQL roles in `.env`: `DATABASE_URL` (`sms_api`), `DATABASE_WORKER_URL` (`sms_worker`), `DATABASE_PAYROLL_URL` (`sms_payroll_reader`), and `DATABASE_ADMIN_URL` (migrations/admin only).
- **OTP & Auth Protection:** Hash OTPs with `OTP_HASH_SECRET` via HMAC-SHA256 and `crypto.timingSafeEqual`, enforce Redis TTL + resend cooldowns, and keep registration/login endpoints safe from enumeration or replay.
- **PII & Logs:** Never log passwords, Bearer tokens, OTP codes, or full payment payloads in production logs.

---

## 10. Quick Commands Reference

| Task | Command |
|---|---|
| Start backing services (Postgres, Redis, Keycloak, MinIO, Prometheus) | `docker compose up -d` |
| Generate Drizzle SQL migrations | `pnpm db:generate` |
| Apply Drizzle migrations | `pnpm db:migrate` |
| Seed PostgreSQL + sync Keycloak users | `pnpm db:seed` |
| Run all apps in dev mode | `pnpm dev` |
| Run API / Web / Worker individually | `pnpm dev:api` / `pnpm dev:web` / `pnpm dev:worker` |
| Build entire monorepo | `pnpm build` |
| Run API E2E invariant tests | `pnpm --filter @sms/api test` |
| Lint workspace | `pnpm lint` |

---

*Modular topic rules are also maintained in `.agents/rules/` (`architecture.md`, `code-style.md`, `git-workflow.md`, `testing.md`, `security.md`).*
