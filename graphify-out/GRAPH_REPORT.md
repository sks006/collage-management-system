# Graph Report - collage management system  (2026-12-05)

## Corpus Check
- 262 files · ~85,526 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .nxt 1)

## Summary
- 2049 nodes · 4407 edges · 137 communities (104 shown, 33 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 357 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f73b9649`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cn
- 0000_rich_nighthawk.sql
- seed.ts
- AcademicRepository
- package.json
- PeriodCloseService
- web/package.json
- worker/package.json
- api/src/main.ts
- Roles
- common.schema.ts
- ref_nestjs_common
- LeaveController
- RolesGuard
- app.module.ts
- PaymentRepository
- outbox-consumer.ts
- AuditService
- AuthController
- Dhaka Model College · Institutional Management System (SMS)
- StaffController
- AttendanceService
- StudentController
- database/package.json
- S3Service
- Dhaka Model College — School Management System (SMS)
- use-staff-slice.ts
- InvoiceController
- .post
- compilerOptions
- compilerOptions
- .log
- row-scope.middleware.ts
- use-payroll-slice.ts
- steps
- nx.json
- api/package.json
- notice.repository.ts
- use-finance-slice.ts
- dependencies
- AuthService
- SearchService
- RowScope
- transport.ts
- use-dashboard-slice.ts
- LedgerController
- Added
- .get
- 🗄️ Database Architecture & Schema Specification
- Specification: Live Auth Completion, Mock Data Purge & Database Seeding
- PayrollService
- use-attendance-slice.ts
- 📋 Part 2: Module Specifications & Definition-of-Done Checklists
- IHttpTransport
- PeriodCloseController
- use-student-slice.ts
- Changelog
- keycloak
- 🔐 User Sign-Up, Gmail OTP Verification & Role Approval Specification
- rules
- OutboxConsumer
- NoticeController
- SearchController
- NotificationProcessor
- shared/package.json
- Added & Completed
- api-client.ts
- services/index.ts
- minio
- postgres
- PaymentReconcileProcessor
- Authentication & Authorization Architecture Specification
- School and college management system: architecture
- datasources
- compilerOptions
- apiClient
- PdfGenerationProcessor
- compilerOptions
- services
- scrape_configs
- types/index.ts
- allowBuilds
- redis.module.ts
- src/services/attendance.service.ts
- src/services/leave.service.ts
- tsconfig.base.json
- grafana
- Git Workflow & Change-Tracking Rules
- Testing & Quality Assurance Rules
- nest-cli.json
- scripts
- healthcheck
- prometheus
- redis
- 📁 The Total Project Layout (Modular Monorepo)
- 🛡️ RBAC & Role-Based Frontend Specification
- database/tsconfig.json
- shared/tsconfig.json
- finance.service.ts
- sidebar-context.tsx
- src/services/academic.service.ts
- 1. Architecture: Nx Modular Monolith
- 2. Database: PostgreSQL as Single Source of Truth
- 3. Asynchronous Processing: Transactional Outbox Worker Engine
- 4. Identity & Authentication: Self-Hosted Keycloak OIDC with Stateless JWT Verification
- 5. Financial Operations: Append-Only Double-Entry Ledger
- 6. High-Volume Attendance: Monthly Range Partitioning
- 7. Payment Integration: Aggregator Webhooks & BEFTN Bank Dispatches
- 8. Search Architecture: ID-Only PostgreSQL Trigram Search
- 9. Payroll Workflow: Maker-Checker Approval with Period Close Gate
- 10. Communication: Bangladesh SMS Gateway Integration and Deduplication
- Benchmark Report: PostgreSQL Trigram (`pg_trgm`) vs Full-Text Bangla Search
- Runbook: Weekend Cutover and Rollback Plan (Go-Live)
- .eslintrc.json
- paths
- @nestjs/core@^11.0.0
- src/services/payroll.service.ts
- 8. Verification & Test Metrics
- vitest
- auth.ts
- Runbook: PostgreSQL Disaster Recovery & Restore Drill
- @aws-sdk/s3-request-presigner
- drizzle-orm@^0.38.2
- @fastify/helmet@^13.0.0
- ioredis
- @nestjs/common@^11.0.0
- @nestjs/platform-fastify
- @sentry/node@^8.40.0
- @sms/database@workspace:*
- zod@^3.24.1
- role-training-matrix.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 50 edges
2. `Roles()` - 49 edges
3. `react` - 40 edges
4. `useToast()` - 40 edges
5. `DatabaseInstance` - 35 edges
6. `AuthService` - 29 edges
7. `Card()` - 29 edges
8. `IHttpTransport` - 29 edges
9. `Button` - 28 edges
10. `CardHeader()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Phase 5: Money Out / Payroll` --references--> `PayrollService`  [INFERRED]
  CHANGELOG.MD → apps/api/src/modules/payroll/services/payroll.service.ts
- `🧱 Phase 2: Core Platform & Academic Structure (Weeks 5–8)` --references--> `AuditService`  [INFERRED]
  docs/feature_checklist_by_phase.md → apps/api/src/shared/audit/audit.service.ts
- `Decision` --references--> `RowScope`  [INFERRED]
  docs/adr/0008-id-only-postgres-search-with-pg-trgm.md → apps/api/src/shared/middleware/row-scope.middleware.ts
- `5. Indexing & Bangla/English Search Strategy` --references--> `RowScope`  [INFERRED]
  docs/database_design_specification.md → apps/api/src/shared/middleware/row-scope.middleware.ts
- `1. Role Hierarchy & Default Landing Map` --references--> `RowScope`  [INFERRED]
  docs/rbac_and_frontend_matrix.md → apps/api/src/shared/middleware/row-scope.middleware.ts

## Import Cycles
- None detected.

## Communities (137 total, 33 thin omitted)

### Community 0 - "cn"
Cohesion: 0.05
Nodes (95): KeycloakCallbackContent(), KeycloakCallbackPage(), LoginPage(), OnboardingStep, RegisterPage(), SignupPage(), AcademicPage(), AttendancePage() (+87 more)

### Community 1 - "0000_rich_nighthawk.sql"
Cohesion: 0.06
Nodes (58): audit_log_no_modify, audit.prevent_audit_mutation(), finance.prevent_ledger_mutation(), idx_role_request_pending, ledger_entry_no_modify, notice_fts_idx, outbox_job_status_next_idx, people.role_request (+50 more)

### Community 2 - "seed.ts"
Cohesion: 0.09
Nodes (36): schema, academicSchema, academicYear, classTable, section, subject, teacherSection, term (+28 more)

### Community 3 - "AcademicRepository"
Cohesion: 0.07
Nodes (4): AcademicModule, AcademicController, AcademicRepository, AcademicService

### Community 4 - "package.json"
Cohesion: 0.06
Nodes (46): dependencies, @fastify/static@^8.1.1, devDependencies, eslint@^9.15.0, eslint-config-prettier@^9.1.0, nx@^20.0.0, @nx/devkit@^20.0.0, @nx/eslint@^20.0.0 (+38 more)

### Community 5 - "PeriodCloseService"
Cohesion: 0.05
Nodes (28): PeriodCloseRepository, PeriodCloseService, RequestIdMiddleware, initiatePaymentAction(), 🛠️ Phase 0: De-risk & Foundation (Weeks 1–3), 🔐 Phase 1: Identity, Auth & RBAC (Weeks 3–5), 🧱 Phase 2: Core Platform & Academic Structure (Weeks 5–8), 🔒 Phase 4: Period Close & Money In (Weeks 16–22) (+20 more)

### Community 6 - "web/package.json"
Cohesion: 0.06
Nodes (42): dependencies, clsx@^2.1.1, date-fns@^4.1.0, lucide-react@^0.468.0, next@^15.0.3, react@^19.0.0, react-dom@^19.0.0, @sms/shared@workspace:* (+34 more)

### Community 7 - "worker/package.json"
Cohesion: 0.06
Nodes (43): dependencies, @aws-sdk/client-s3@^3.700.0, drizzle-orm@^0.38.2, @nestjs/common@^11.0.0, @nestjs/core@^11.0.0, nodemailer@^10.6.1, pdfkit@^0.21.0, pg@^8.13.1 (+35 more)

### Community 8 - "api/src/main.ts"
Cohesion: 0.06
Nodes (20): 10. Quick Commands Reference, 1. Project Context & Tech Stack, 2. Monorepo Structure & Module Boundaries, 4. Backend Guidelines (`apps/api` & `apps/worker`), 5. Frontend Guidelines (`apps/web`), 6. Code Style & Naming Conventions, 7. Testing & Verification, 8. Git Workflow & Change Tracking (+12 more)

### Community 9 - "Roles"
Cohesion: 0.12
Nodes (4): PayrollController, AuthenticatedUser, CurrentUser, Roles()

### Community 10 - "common.schema.ts"
Cohesion: 0.07
Nodes (31): bulkTeacherAssignmentSchema, createAcademicYearSchema, createClassSchema, createSectionSchema, createSubjectSchema, createTermSchema, teacherAssignmentSchema, attendanceBatchSchema (+23 more)

### Community 11 - "ref_nestjs_common"
Cohesion: 0.16
Nodes (5): InvoiceRepository, LedgerRepository, DATABASE_CONNECTION, databaseProvider, DatabaseInstance

### Community 12 - "LeaveController"
Cohesion: 0.08
Nodes (5): LeaveController, LeaveModule, LeaveRepository, LeaveService, Phase 3: Attendance & Leave

### Community 13 - "RolesGuard"
Cohesion: 0.21
Nodes (9): Identity, Authentication & Authorization, ROLES_KEY, JwtAuthGuard, RolesGuard, ZodValidationPipe, 🏗️ 1. Backend API Layout (`apps/api`), 4.2 Controller & Guard Parity (`auth.controller.ts` & `roles.guard.ts`), Role (+1 more)

### Community 14 - "app.module.ts"
Cohesion: 0.08
Nodes (11): AttendanceModule, AuthModule, FinanceModule, NoticeModule, PeopleModule, SearchModule, AuditModule, DatabaseModule (+3 more)

### Community 15 - "PaymentRepository"
Cohesion: 0.09
Nodes (4): PaymentController, PaymentRepository, PaymentService, 7. Student Finance — Ledger, Invoices & Payments (`finance`)

### Community 16 - "outbox-consumer.ts"
Cohesion: 0.12
Nodes (12): assertLine128(), BeftnDispatchProcessor, padLeft(), padRight(), logger, WorkerModule, createDb(), createDbPool() (+4 more)

### Community 17 - "AuditService"
Cohesion: 0.08
Nodes (8): AttendanceRepository, PayrollModule, PayrollRepository, AuditService, OutboxService, 3.2 Registration & Mail Verification Flow (Transactional Outbox Pattern), 11. System — Outbox, Audit, S3/R2 & Observability (`shared`), correctionRequest

### Community 18 - "AuthController"
Cohesion: 0.15
Nodes (7): AuthController, CallbackDto, DecideRoleRequestDto, LoginDto, ProvisionUserDto, RegisterDto, VerifyOtpDto

### Community 19 - "Dhaka Model College · Institutional Management System (SMS)"
Cohesion: 0.07
Nodes (26): 1. Environment Setup, 1. Identity & Access Management (IAM), 2. Academic Lifecycle, 2. Infrastructure Bootstrapping, 3. Biometric Attendance & Period Close, 3. Database Migration & Institutional Seeding, 4. Finance & Append-Only General Ledger, 4. Launching the Applications (+18 more)

### Community 20 - "StaffController"
Cohesion: 0.10
Nodes (3): StaffController, StaffRepository, StaffService

### Community 21 - "AttendanceService"
Cohesion: 0.13
Nodes (4): AttendanceController, AttendanceService, 📋 Phase 3: Attendance & Leave (Weeks 8–16), 4. Attendance — Student & Staff (`attendance`)

### Community 23 - "database/package.json"
Cohesion: 0.10
Nodes (22): dependencies, drizzle-orm@^0.38.2, pg@^8.13.1, devDependencies, drizzle-kit@^0.30.1, @types/pg@^8.11.10, typescript@^5.7.2, drizzle-orm (+14 more)

### Community 24 - "S3Service"
Cohesion: 0.10
Nodes (15): S3Service, 0. Mandatory Guardrails Before Coding, 1.1 Create Idempotent Database Seed (`packages/database/src/seed.ts`), 1.2 Register Seed Scripts, 1.3 Purge `databaseStore` Fallback (`apps/web/src/app/api/v1/[...slug]/route.ts`), 1. Phase 1 (P0 — Immediate): Institutional Seed Script & Full Mock Removal, 2. Phase 2 (P1): Standalone Keycloak SSO & Google OAuth Wiring, 3.1 PDF Generation Engine (`pdf-generation.processor.ts`) (+7 more)

### Community 25 - "Dhaka Model College — School Management System (SMS)"
Cohesion: 0.10
Nodes (20): 10. Summary Assessment & Recommendations, 1. Executive Summary, 2. Monorepo Workspace Inventory, 3.1 Schema Breakdown, 3.2 Database Engine Safety Invariants, 3. Database Architecture & Safety Invariants, 4. Backend API Layer (`apps/api`), 5. Background Worker Engine (`apps/worker`) (+12 more)

### Community 26 - "use-staff-slice.ts"
Cohesion: 0.19
Nodes (7): staffApi, StaffApiService, CreateStaffInput, IStaffHandlers, RoleRequestItem, StaffItem, useStaffSlice()

### Community 28 - ".post"
Cohesion: 0.19
Nodes (6): leaveApi, LeaveApiService, ApplyLeaveInput, ILeaveHandlers, LeaveRequestItem, useLeaveSlice()

### Community 29 - "compilerOptions"
Cohesion: 0.11
Nodes (19): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 30 - "compilerOptions"
Cohesion: 0.11
Nodes (19): compilerOptions, baseUrl, declaration, emitDecoratorMetadata, experimentalDecorators, importHelpers, lib, module (+11 more)

### Community 31 - ".log"
Cohesion: 0.12
Nodes (13): 3. Non-Negotiable Architectural & Safety Invariants, 4.1 Database Roles (`infra/docker/postgres/init.sql`), 4.2 Append-Only Trigger Guard, 4. Database Security, Roles & Append-Only Enforcement, 2.1 Update `.env.example` (and Local `.env`), 2.2 Database Migration & Table Creation (`packages/database`), 2. Environment Variables & Database Setup, 3. End-to-End Authentication & Approval Flow (+5 more)

### Community 32 - "row-scope.middleware.ts"
Cohesion: 0.16
Nodes (6): StudentRepository, GetRowScope, FastifyRequest, FastifyRequest, enrollment, student

### Community 33 - "use-payroll-slice.ts"
Cohesion: 0.19
Nodes (6): payrollApi, PayrollApiService, IPayrollHandlers, PayrollLineItem, PayrollRunItem, usePayrollSlice()

### Community 34 - "steps"
Cohesion: 0.11
Nodes (17): jobs, validate, name, on, pull_request, push, branches, branches (+9 more)

### Community 35 - "nx.json"
Cohesion: 0.11
Nodes (17): cache, dependsOn, inputs, cache, inputs, namedInputs, default, production (+9 more)

### Community 36 - "api/package.json"
Cohesion: 0.16
Nodes (16): devDependencies, @nestjs/cli@^11.0.0, @nestjs/testing@^11.0.0, @types/node@^22.10.1, @types/pg@^8.11.10, typescript@^5.7.2, unplugin-swc@^1.5.1, @nestjs/cli (+8 more)

### Community 38 - "use-finance-slice.ts"
Cohesion: 0.24
Nodes (7): financeApi, FinanceApiService, CreateInvoiceInput, IFinanceHandlers, InvoiceItem, LedgerItem, useFinanceSlice()

### Community 39 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, @aws-sdk/client-s3@^3.700.0, @fastify/cors@^10.0.1, @fastify/static@^8.1.1, jose@^5.9.6, @nestjs/swagger@^8.0.0, pino@^9.5.0, pino-http@^10.3.0 (+8 more)

### Community 41 - "SearchService"
Cohesion: 0.16
Nodes (4): SearchRepository, SearchService, 📢 Phase 6: Communication & Search (Weeks 26–28), 10. Search (`search`)

### Community 42 - "RowScope"
Cohesion: 0.17
Nodes (14): RowScope, 1. Project Overview & Scale, 2. Ten Non-Negotiable Architectural Invariants, 3.1 Container Architecture, 3.2 Canonical Repository Layout (`sms-monorepo`), 3. System Architecture & Bounded Contexts, 4. Database Schemas & Security Enforcement, 5.1 Attendance -> Period Close -> Payroll Gate (+6 more)

### Community 43 - "transport.ts"
Cohesion: 0.26
Nodes (8): defaultTransport, ActionResult, AsyncState, noticeApi, NoticeApiService, CreateNoticeInput, INoticeHandlers, NoticeItem

### Community 44 - "use-dashboard-slice.ts"
Cohesion: 0.21
Nodes (6): dashboardApi, DashboardApiService, DashboardMetrics, DashboardRoleRequestItem, IDashboardHandlers, useDashboardSlice()

### Community 46 - "Added"
Cohesion: 0.14
Nodes (10): RowScopeMiddleware, Added, Phase 0: De-Risk & Foundation, Phase 1: Identity, Auth & RBAC, Phase 2: Core Platform & Academic Structure, Phase 4: Period Close & Money In, Phase 5: Money Out / Payroll, Phase 6: Communication & Search (+2 more)

### Community 47 - ".get"
Cohesion: 0.34
Nodes (7): academicApi, AcademicApiService, AcademicYear, ClassItem, IAcademicHandlers, SectionItem, useAcademicSlice()

### Community 48 - "🗄️ Database Architecture & Schema Specification"
Cohesion: 0.14
Nodes (13): 1. Schema Map (9 Bounded PostgreSQL Schemas), 2. Entity-Relationship Overview (Core Domain Boundaries), 3.1 `attendance.period_event` (Range-Partitioned High-Volume Table), 3.2 `attendance.daily_summary` (Derived Materialized View), 3.3 `attendance.period_close` (The Gate Between Attendance & Payroll), 3.4 `finance.ledger_entry` (Strictly Append-Only Financial Truth), 3.5 `outbox.job` (Single Transactional Queue & Scheduler), 3. Critical Table Specifications & DDL (+5 more)

### Community 49 - "Specification: Live Auth Completion, Mock Data Purge & Database Seeding"
Cohesion: 0.14
Nodes (13): 1. Objective & Strict Execution Sequence, 2.1 Required `.env` Configuration, 2.2 Infrastructure Health Check, 2. Environment & Infrastructure Prerequisites, 3.1 Backend Auth Hardening (`apps/api`), 3.2 Frontend Auth & Route Guards (`apps/web`), 3. Stage 1: Complete Real Login, Registration & Auth, 5.1 Keycloak + PostgreSQL Sync in `packages/database/src/seed.ts` (+5 more)

### Community 51 - "use-attendance-slice.ts"
Cohesion: 0.28
Nodes (6): attendanceApi, AttendanceApiService, IAttendanceHandlers, PeriodCloseItem, StudentRosterItem, INITIAL_ROSTERS

### Community 52 - "📋 Part 2: Module Specifications & Definition-of-Done Checklists"
Cohesion: 0.15
Nodes (12): 1. Identity & Access (`auth`), 2. Academic Structure (`academic`), 3. People — Students & Staff (`people`), 5. Leave & Calendar (`leave`), 8. Payroll — Runs, Computation & Dispatch (`payroll`), 9. Notices & Communication (`notice`), 🔵 Attendance & Time, 🟢 Core & Platform (+4 more)

### Community 53 - "IHttpTransport"
Cohesion: 0.17
Nodes (6): Backend Service Conventions (`apps/api` & `apps/worker`), Code Style & Pattern Rules, Formatting & Naming, Frontend Conventions (`apps/web`), Language & Type Safety, IHttpTransport

### Community 55 - "use-student-slice.ts"
Cohesion: 0.35
Nodes (5): studentApi, StudentApiService, EnrollStudentInput, IStudentHandlers, StudentItem

### Community 56 - "Changelog"
Cohesion: 0.17
Nodes (11): [2.2.0] - 2026-11-21, [2.3.0] - 2026-11-21, [2.4.0] - 2026-11-21, [2.5.0] - 2026-11-21, [2.6.0] - 2026-11-21, Added & Improved, Added & Improved, Changelog (+3 more)

### Community 57 - "keycloak"
Cohesion: 0.17
Nodes (12): KC_DB, KEYCLOAK_ADMIN, KEYCLOAK_ADMIN_PASSWORD, command, container_name, depends_on, environment, image (+4 more)

### Community 58 - "🔐 User Sign-Up, Gmail OTP Verification & Role Approval Specification"
Cohesion: 0.17
Nodes (11): 1. Core Onboarding Concept, 2. End-to-End Registration & Approval Sequence, 3.1 Keycloak Realm Settings (`infra/keycloak/realm-export.json`), 3.2 Environment Secrets (`.env`), 3. Keycloak Password Policy & Gmail SMTP Configuration, 4. HTTP-Only Session Cookies & Auto-Login (`apps/web`), 5. Role Onboarding Matrix, 6. Database Schema Addition (`people.role_request`) (+3 more)

### Community 59 - "rules"
Cohesion: 0.17
Nodes (11): description, summary, groups, name, rules, severity, alert, annotations (+3 more)

### Community 60 - "OutboxConsumer"
Cohesion: 0.22
Nodes (5): Architecture & Monorepo Rules, Dependency & Module Boundaries, Modular Monolith Topology, Non-Negotiable Architectural Patterns, OutboxConsumer

### Community 64 - "shared/package.json"
Cohesion: 0.22
Nodes (10): dependencies, zod@^3.24.1, devDependencies, typescript@^5.7.2, typescript, zod, main, name (+2 more)

### Community 65 - "Added & Completed"
Cohesion: 0.49
Nodes (9): DELETE(), GET(), PATCH(), POST(), proxyToBackend(), PUT(), RouteContext, Added & Completed (+1 more)

### Community 66 - "api-client.ts"
Cohesion: 0.20
Nodes (7): ApiError, ApiRequestOptions, generateRequestId(), refreshBrowserAccessToken(), resolveAuthToken(), StudentDto, studentService

### Community 67 - "services/index.ts"
Cohesion: 0.20
Nodes (6): LoginRequest, RegisterRequest, NoticeDto, noticeService, StaffDto, staffService

### Community 68 - "minio"
Cohesion: 0.20
Nodes (10): MINIO_ROOT_PASSWORD, MINIO_ROOT_USER, command, container_name, environment, image, ports, restart (+2 more)

### Community 69 - "postgres"
Cohesion: 0.20
Nodes (10): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, container_name, environment, image, ports, restart (+2 more)

### Community 71 - "Authentication & Authorization Architecture Specification"
Cohesion: 0.22
Nodes (8): 1. Overview, 2. Repository Map for Auth & Verification, 3.1 OIDC Sign-In & Callback Flow, 3. End-to-End Authentication Flows, 5. Database Schema & Migration Workflow, 6. Environment Variables Checklist, 7. Documentation Maintenance & Finishing Checklist, Authentication & Authorization Architecture Specification

### Community 72 - "School and college management system: architecture"
Cohesion: 0.22
Nodes (8): Attendance, fees and payroll, Decisions, How the system fits together, Invoices, waivers and refunds, Leave and attendance corrections, Month close, payroll and payout, School and college management system: architecture, Still to confirm

### Community 73 - "datasources"
Cohesion: 0.22
Nodes (8): apiVersion, datasources, access, editable, isDefault, name, type, url

### Community 74 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, module, outDir, target, extends, include

### Community 75 - "apiClient"
Cohesion: 0.43
Nodes (3): apiClient(), DefaultHttpTransport, 6.3 Slicer Layout & SOLID Domain Slices (`apps/web/src/slicer/`)

### Community 77 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, module, outDir, target, extends, include

### Community 78 - "services"
Cohesion: 0.25
Nodes (7): services, version, volumes, grafanadata, miniodata, pgdata, redisdata

### Community 79 - "scrape_configs"
Cohesion: 0.25
Nodes (7): global, scrape_interval, scrape_configs, job_name, metrics_path, static_configs, targets

### Community 80 - "types/index.ts"
Cohesion: 0.25
Nodes (5): OUTBOX_EVENT_TYPES, OutboxEventType, ApiError, ApiResponse, ROLES

### Community 81 - "allowBuilds"
Cohesion: 0.25
Nodes (7): allowBuilds, esbuild, nx, @parcel/watcher, @scarf/scarf, @swc/core, packages

### Community 82 - "redis.module.ts"
Cohesion: 0.38
Nodes (3): RedisModule, REDIS_CLIENT, redisProvider

### Community 83 - "src/services/attendance.service.ts"
Cohesion: 0.33
Nodes (3): AttendanceBatchDto, AttendanceRecordDto, attendanceService

### Community 85 - "tsconfig.base.json"
Cohesion: 0.29
Nodes (5): exclude, extends, include, compileOnSave, exclude

### Community 86 - "grafana"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, grafana

### Community 87 - "Git Workflow & Change-Tracking Rules"
Cohesion: 0.33
Nodes (5): Branching Strategy, Commit Message Format, Git Workflow & Change-Tracking Rules, Pre-Commit Verification, Versioning & Documentation Hygiene

### Community 88 - "Testing & Quality Assurance Rules"
Cohesion: 0.33
Nodes (5): Mandatory Institutional Invariants, Test Framework & Structure, Testing Guidelines & Expectations, Testing & Quality Assurance Rules, Verification Commands

### Community 89 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 90 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, start, test

### Community 92 - "healthcheck"
Cohesion: 0.53
Nodes (6): interval, retries, test, timeout, healthcheck, healthcheck

### Community 93 - "prometheus"
Cohesion: 0.33
Nodes (6): container_name, image, ports, restart, volumes, prometheus

### Community 94 - "redis"
Cohesion: 0.33
Nodes (6): container_name, image, ports, restart, volumes, redis

### Community 95 - "📁 The Total Project Layout (Modular Monorepo)"
Cohesion: 0.33
Nodes (5): 🖥️ 2. Frontend Layout (`apps/web`), ⚙️ 3. Background Worker Layout (`apps/worker`), 📦 4. Shared Packages & Infrastructure (`packages/` & `infra/`), 🔄 5. End-to-End Authentication, Request & Outbox Flow, 📁 The Total Project Layout (Modular Monorepo)

### Community 96 - "🛡️ RBAC & Role-Based Frontend Specification"
Cohesion: 0.33
Nodes (5): 1. Role Hierarchy & Default Landing Map, 2. Authentication & Redirect Sequence, 3. Frontend Route & Navigation Matrix (`apps/web/src/app/(dashboard)`), 4. Defense-in-Depth Enforcement Layers, 🛡️ RBAC & Role-Based Frontend Specification

### Community 97 - "database/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, outDir, rootDir, extends, include

### Community 98 - "shared/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, outDir, rootDir, extends, include

### Community 99 - "finance.service.ts"
Cohesion: 0.50
Nodes (3): financeService, InvoiceDto, LedgerDto

### Community 101 - "src/services/academic.service.ts"
Cohesion: 0.40
Nodes (4): academicService, AcademicYearDto, ClassDto, SectionDto

### Community 102 - "1. Architecture: Nx Modular Monolith"
Cohesion: 0.40
Nodes (4): 1. Architecture: Nx Modular Monolith, Consequences, Context, Decision

### Community 103 - "2. Database: PostgreSQL as Single Source of Truth"
Cohesion: 0.40
Nodes (4): 2. Database: PostgreSQL as Single Source of Truth, Consequences, Context, Decision

### Community 104 - "3. Asynchronous Processing: Transactional Outbox Worker Engine"
Cohesion: 0.40
Nodes (4): 3. Asynchronous Processing: Transactional Outbox Worker Engine, Consequences, Context, Decision

### Community 105 - "4. Identity & Authentication: Self-Hosted Keycloak OIDC with Stateless JWT Verification"
Cohesion: 0.40
Nodes (4): 4. Identity & Authentication: Self-Hosted Keycloak OIDC with Stateless JWT Verification, Consequences, Context, Decision

### Community 106 - "5. Financial Operations: Append-Only Double-Entry Ledger"
Cohesion: 0.40
Nodes (4): 5. Financial Operations: Append-Only Double-Entry Ledger, Consequences, Context, Decision

### Community 107 - "6. High-Volume Attendance: Monthly Range Partitioning"
Cohesion: 0.40
Nodes (4): 6. High-Volume Attendance: Monthly Range Partitioning, Consequences, Context, Decision

### Community 108 - "7. Payment Integration: Aggregator Webhooks & BEFTN Bank Dispatches"
Cohesion: 0.40
Nodes (4): 7. Payment Integration: Aggregator Webhooks & BEFTN Bank Dispatches, Consequences, Context, Decision

### Community 109 - "8. Search Architecture: ID-Only PostgreSQL Trigram Search"
Cohesion: 0.40
Nodes (4): 8. Search Architecture: ID-Only PostgreSQL Trigram Search, Consequences, Context, Decision

### Community 110 - "9. Payroll Workflow: Maker-Checker Approval with Period Close Gate"
Cohesion: 0.40
Nodes (4): 9. Payroll Workflow: Maker-Checker Approval with Period Close Gate, Consequences, Context, Decision

### Community 111 - "10. Communication: Bangladesh SMS Gateway Integration and Deduplication"
Cohesion: 0.40
Nodes (4): 10. Communication: Bangladesh SMS Gateway Integration and Deduplication, Consequences, Context, Decision

### Community 112 - "Benchmark Report: PostgreSQL Trigram (`pg_trgm`) vs Full-Text Bangla Search"
Cohesion: 0.40
Nodes (4): Benchmark Methodology, Benchmark Report: PostgreSQL Trigram (`pg_trgm`) vs Full-Text Bangla Search, Conclusion & Architectural Recommendation, Results Summary

### Community 113 - "Runbook: Weekend Cutover and Rollback Plan (Go-Live)"
Cohesion: 0.40
Nodes (4): Execution Sequence (Cutover Weekend), Pre-Cutover Checklist (T - 24 Hours), Rollback Plan, Runbook: Weekend Cutover and Rollback Plan (Go-Live)

### Community 114 - ".eslintrc.json"
Cohesion: 0.40
Nodes (4): ignorePatterns, overrides, plugins, root

### Community 115 - "paths"
Cohesion: 0.40
Nodes (5): paths, fastify, rxjs, @sms/database, @sms/shared

### Community 116 - "@nestjs/core@^11.0.0"
Cohesion: 0.33
Nodes (4): @nestjs/core@^11.0.0, pg@^8.13.1, @nestjs/core, pg

### Community 117 - "src/services/payroll.service.ts"
Cohesion: 0.50
Nodes (3): PayrollLineDto, PayrollRunDto, payrollService

### Community 118 - "8. Verification & Test Metrics"
Cohesion: 0.50
Nodes (4): 8.1 Automated Invariant Safety Tests, 8.2 Production Build Verification, 8.3 Zero Mock Audit, 8. Verification & Test Metrics

## Knowledge Gaps
- **33 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `apiClient()` connect `apiClient` to `Added & Completed`, `api-client.ts`, `services/index.ts`, `finance.service.ts`, `src/services/academic.service.ts`, `PeriodCloseService`, `transport.ts`, `src/services/attendance.service.ts`, `src/services/leave.service.ts`, `src/services/payroll.service.ts`, `8. Verification & Test Metrics`, `Dhaka Model College — School Management System (SMS)`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.054106734776179596 - nodes in this community are weakly interconnected._
- **Why does `Added & Completed` connect `Added & Completed` to `PaymentReconcileProcessor`, `AuthService`, `api/src/main.ts`, `apiClient`, `RolesGuard`, `AuthController`, `Changelog`, `NotificationProcessor`, `.log`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Should `0000_rich_nighthawk.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.06497175141242938 - nodes in this community are weakly interconnected._
- **Why does `react` connect `cn` to `use-payroll-slice.ts`, `sidebar-context.tsx`, `web/package.json`, `use-finance-slice.ts`, `transport.ts`, `use-dashboard-slice.ts`, `.get`, `use-attendance-slice.ts`, `use-student-slice.ts`, `use-staff-slice.ts`, `.post`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Should `seed.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09200603318250378 - nodes in this community are weakly interconnected._
- **Should `AcademicRepository` be split into smaller, more focused modules?**
  _Cohesion score 0.06567992599444958 - nodes in this community are weakly interconnected._