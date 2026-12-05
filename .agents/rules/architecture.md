# Architecture & Monorepo Rules

## Modular Monolith Topology

This workspace is an Nx 20 + pnpm 9 monorepo (`apps/*`, `packages/*`):

- `apps/web` — Next.js 15 App Router frontend + server-side BFF proxy (`/api/v1/[...slug]`)
- `apps/api` — NestJS 11 + Fastify 5 core REST API (`/api/v1`, Swagger at `/api/docs`)
- `apps/worker` — NestJS 11 background outbox processor daemon
- `packages/database` — PostgreSQL 16 schemas (9 isolated schemas), Drizzle ORM client/pool, migrations, and idempotent seed (`seed.ts`)
- `packages/shared` — Shared TypeScript types and Zod validation schemas

## Dependency & Module Boundaries

Enforced via `@nx/enforce-module-boundaries` (`.eslintrc.json`, `nx.json`):

- `scope:app` packages may depend **only** on `scope:shared` and `scope:database`.
- `scope:database` and `scope:shared` have no app dependencies (`onlyDependOnLibsWithTags: []`).
- Inside `apps/api/src/modules/`, domain modules (`academic`, `attendance`, `auth`, `finance`, `leave`, `notice`, `payroll`, `people`, `search`) must follow `controllers/`, `services/`, `repositories/` layering and must not cross-import internal repositories/services from sibling domain modules directly when shared DB/shared contracts or events apply.

## Non-Negotiable Architectural Patterns

1. **PostgreSQL Single Source of Truth & Transactional Outbox:**
   - Never introduce BullMQ or Redis-backed job queues.
   - Enqueue async tasks via `OutboxService.publish(type, payload, idempotencyKey, tx)` inside the same Drizzle transaction as domain writes.
   - `OutboxConsumer` in `apps/worker` claims jobs using `FOR UPDATE SKIP LOCKED` and retries failures with exponential backoff.

2. **Append-Only Financial & Audit Tables:**
   - `finance.ledger_entry` and `audit.log` are strictly append-only (enforced by PostgreSQL triggers/grants).
   - Never execute `UPDATE` or `DELETE` on these tables; post offsetting entries referencing `reversalOf`.

3. **Payroll Isolation:**
   - Payroll calculation must read ONLY `APPROVED`/`LOCKED` `attendance.period_close` records. Never query `attendance.period_event`.

4. **Frontend Three-Tier Single-Gateway Pattern:**
   - UI / Slicer hooks (`apps/web/src/slicer/`) ➔ Typed Services (`apps/web/src/services/`) ➔ `apiClient<T>()` (`apps/web/src/lib/api-client.ts`) ➔ BFF Proxy (`apps/web/src/app/api/v1/[...slug]/route.ts`) ➔ NestJS API (`http://127.0.0.1:4000`).
   - Do not use raw `fetch("/api/...")` calls anywhere outside `api-client.ts` and `route.ts`.

5. **Observability & Health:**
   - Propagate `X-Request-ID` across frontend gateway, BFF proxy, and Fastify API middleware.
   - Use structured Pino logging (`apps/api`, `apps/worker`) and Prometheus metrics (`infra/prometheus/`).
