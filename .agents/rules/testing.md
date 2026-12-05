# Testing & Quality Assurance Rules

## Test Framework & Structure

- **Framework:** Vitest (`apps/api/vitest.config.mts`, `globals: true`, `environment: "node"`, SWC compilation via `unplugin-swc`).
- **Test Style:** BDD `describe` / `it` / `expect` assertions.
- **Primary Suite:** `apps/api/test/e2e-invariants.spec.ts` validates core institutional safety invariants against PostgreSQL and domain generators.

## Mandatory Institutional Invariants

Every test run and future expansion must preserve and verify:

1. **Invariant 1 — Append-Only Ledger Enforcement:**
   - `INSERT` into `finance.ledger_entry` succeeds.
   - `UPDATE` and `DELETE` on `finance.ledger_entry` throw PostgreSQL trigger/permission errors (`append-only` / `permission denied`).
2. **Invariant 2 — Maker-Checker Approval Segregation:**
   - Period close approvals and payroll run approvals reject self-approval (`creatorId === approverId`).
3. **Invariant 3 — Idempotent MFS Payment Processing:**
   - Duplicate webhook/IPN deliveries with the same `tran_id` / `idempotencyKey` never double-credit `finance.ledger_entry`.
4. **Invariant 4 — Bangladesh Bank 128-Byte BEFTN Formatting:**
   - All generated BEFTN lines (Record Types `1`, `5`, `6`, `8`, `9`) strictly measure 128 ASCII characters.

## Testing Guidelines & Expectations

- Write deterministic unit and integration tests for all new services, guards, processors, and financial calculations.
- Never use hardcoded fallback user UUIDs (`00000000-0000-0000-0000-000000000001`) in tests or production code; generate ephemeral test identifiers with `randomUUID()`.
- Never relax assertions or report skipped/unrun checks as passing.
- CI (`.github/workflows/ci.yml`) runs build dry-run and `pnpm test` on pushes and PRs to `main` (Node 20, pnpm 9).

## Verification Commands

```bash
# Run API E2E safety invariant tests (requires PostgreSQL on 127.0.0.1:5432)
pnpm --filter @sms/api test

# Run full workspace build verification
pnpm build

# Run workspace linting
pnpm lint
```
