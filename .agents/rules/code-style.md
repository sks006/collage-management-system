# Code Style & Pattern Rules

## Language & Type Safety

- TypeScript 5.7 strict mode is enabled (`"strict": true`, `"noImplicitOverride": true`, `"noImplicitReturns": true`, `"noFallthroughCasesInSwitch": true` in `tsconfig.base.json`).
- Avoid `any` in new APIs, DTOs, and slice contracts; prefer Zod schemas in `@sms/shared` and typed interfaces in `apps/web/src/slicer/*/*.types.ts`.
- Use path aliases consistently:
  - Monorepo packages: `@sms/database`, `@sms/shared`
  - Next.js frontend: `@/*` (`apps/web/src/*`)

## Formatting & Naming

- Indentation: 2 spaces, max line width 100, semicolons enabled, trailing commas (`all`).
- **Functions, methods, variables:** `camelCase`
- **Classes, interfaces, type aliases, React components, NestJS modules/guards:** `PascalCase`
- **Constants & enum values:** `UPPER_SNAKE_CASE`
- **Filenames:** `kebab-case` (e.g., `payment-reconcile.processor.ts`, `use-finance-slice.ts`, `period-close.controller.ts`)

## Backend Service Conventions (`apps/api` & `apps/worker`)

- Keep controllers thin: parse/validate params & DTOs, delegate business logic to services, and enforce `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(...)`.
- Put Drizzle queries inside `repositories/` and wrap multi-table mutations + outbox publishes inside `this.db.transaction(...)`.
- Use `async/await` throughout; throw semantic NestJS HTTP exceptions (`BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `ServiceUnavailableException`) rather than generic errors.
- Always use `127.0.0.1` instead of `localhost` for Node server-to-server default URLs to prevent IPv6 (`::1`) connection errors.

## Frontend Conventions (`apps/web`)

- Mark interactive pages/components with `"use client";` explicitly; keep server-only helpers free of browser globals.
- Follow the SOLID Slicer structure (`apps/web/src/slicer/<domain>/`):
  - `<domain>.types.ts` — immutable domain models & handler interfaces
  - `<domain>.api.ts` — transport class depending on `IHttpTransport` (`defaultTransport`)
  - `use-<domain>-slice.ts` — centralized state, loading flags, toast notifications, and memoized handlers
- Use `xl:grid-cols-4` on 4-column metric card grids and `shrink-0` on `SidebarFooter` to prevent clipping when the 256px sidebar is open.
- Use `formatBDT()` from `@/lib/utils` for BDT currency rendering.
