# Git Workflow & Change-Tracking Rules

## Branching Strategy

- **Primary Branch:** `main` (trunk-based workflow; keep `main` deployable at all times).
- Use descriptive short-lived branches when isolating work:
  - `feature/<topic>` — new domain features or slices
  - `fix/<topic>` or `bugfix/<topic>` — defect and UI layout fixes
  - `hotfix/<topic>` — urgent production patches

## Commit Message Format

Follow **Conventional Commits**:

```text
<type>(<optional-scope>): <imperative summary>
```

Standard types used in this repository:
- `feat:` / `feat(auth):` — new feature
- `fix:` / `fix(ui):` — bug fix
- `docs:` — documentation or specification updates
- `refactor:` — code restructuring without behavior change
- `test:` — test additions or fixes
- `chore:` — tooling, configuration, lockfile, or cleanup tasks

## Versioning & Documentation Hygiene

- Follow Semantic Versioning (`vMAJOR.MINOR.PATCH`) for releases.
- Follow the repository skill in `.agents/skills/skill.md` for every material change:
  1. Update `CHANGELOG.MD` under `## [Unreleased]` with explicit **UI changes**, **Features implemented** (`F-X.X`), **Verification** (actual commands executed), and **Migrations/Config**.
  2. Update `docs/feature_checklist_by_phase.md` only when a feature passes the full Definition of Done.
  3. Update `pnpm-lock.yaml` whenever dependencies are added, removed, or upgraded.

## Pre-Commit Verification

Before committing:
1. Ensure zero mock/demo fallbacks (`DEMO_PERSONAS`, `databaseStore`, `jwt-sms-access`, `demoOtp`) exist in source files.
2. Run `pnpm build` across the monorepo.
3. Run `pnpm --filter @sms/api test` to verify all institutional safety invariants pass.
