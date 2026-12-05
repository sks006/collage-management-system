# Security & Compliance Rules

## Identity, Authentication & Authorization

- **OIDC Provider:** Self-hosted Keycloak 26 (`realm: sms`). Never replace real Keycloak flows with static demo personas (`DEMO_PERSONAS`), mock tokens (`jwt-sms-access`, `jwt-demo-*`), or in-memory stores (`databaseStore`).
- **JWT Verification:** Validate Bearer tokens in `JwtAuthGuard` using `jose` (`createRemoteJWKSet` + `jwtVerify` against Keycloak JWKS endpoint, checking `issuer` and `audience`). Do not use `nest-keycloak-connect`.
- **RBAC & Row-Level Isolation:** Protect endpoints with `RolesGuard` and `@Roles(...)` for the 7 institutional roles (`ADMIN`, `PRINCIPAL`, `TEACHER`, `OFFICE`, `FINANCE`, `PARENT`, `STUDENT`) and enforce `RowScope` filtering where applicable.
- **OTP Security:**
  - Generate 6-digit OTPs with `crypto.randomInt(100000, 1000000)`.
  - Hash OTPs using HMAC-SHA256 (`OTP_HASH_SECRET`) and compare with `crypto.timingSafeEqual`.
  - Enforce Redis TTL (10 minutes) and resend cooldowns (60 seconds). Never return plaintext OTPs (`demoOtp`) in API responses.

## Environment Variables & Secrets Hygiene

- Keep secrets out of git (`.env` must never be committed; `.env.example` holds templates only).
- Rotate development placeholders (`OTP_HASH_SECRET`, `KEYCLOAK_CLIENT_SECRET`, DB passwords, `SMTP_PASSWORD`, S3 keys, `AGGREGATOR_IPN_SECRET`) in staging/production.
- Respect PostgreSQL least-privilege connection strings:
  - `DATABASE_URL` (`sms_api`)
  - `DATABASE_WORKER_URL` (`sms_worker`)
  - `DATABASE_PAYROLL_URL` (`sms_payroll_reader`)
  - `DATABASE_ADMIN_URL` (schema migrations/maintenance only)

## API, Input & Data Protection

- Validate all inbound requests with Zod or strict DTOs; never interpolate untrusted input into raw SQL.
- Enforce CORS (`APP_URL` origin with `credentials: true` in Fastify) and avoid leaking stack traces or internal DB details in client responses (`ErrorInterceptor`).
- Enforce `Idempotency-Key` / `idempotencyKey` deduplication on payment initiation and MFS IPN webhooks (`bKash`, `Nagad`, `SSLCommerz`).
- Preserve immutable audit records in `audit.log` for role approvals, payroll approvals, period closes, and sensitive administrative mutations.
- Never log Bearer tokens, passwords, OTP codes, or unredacted sensitive PII.
