# RALLY Fitness Club — Phase 02 Implementation Log

> **Branch:** `phase-02/backend-db-foundation` (branched from Phase 01 checkpoint `6a09f54`)  
> **Completed (Local + Remote Verified):** 2026-12-30  
> **Local Database Tested:** Isolated local **PostgreSQL 19.0** (`127.0.0.1:55432/rally_audit_clean`, simulated non-superuser `supa_owner` + `rally_api_user`)  
> **Remote Supabase Deployed & Verified:** `AmrSamy227's Project` (**`pgigibkumyxqkcjaanum`**, `eu-west-1`, **PostgreSQL 17.12**, `ACTIVE_HEALTHY`) — 2/2 Prisma migrations applied via `DIRECT_URL`, double-seed verified, `rally_api_user` live runtime permissions + PostgREST HTTP 401 denial + all 5 Express API checks verified.

---

## 1. Preserved Phase 01 & Git Safety

- Phase 01 committed cleanly on `phase-01/foundation-nextjs-migration` as `6a09f54`.
- Working branch `phase-02/backend-db-foundation` created from `6a09f54`.
- `.gitignore` updated to ignore `.env` and `.env.*` (keeping `!.env.example`).
- Preserved untouched: `vercel.json`, legacy Vite root app, `src/Public/249b-6c7f-4b2d-8d69-6e202409e07b.webm`, `src/Public/gemini_generated_video_252edc0d.mp4`, and Phase 01 Next.js pages.

---

## 2. Implemented Files

### Shared Contracts (`packages/shared`)
- `packages/shared/src/dto.ts`: `HealthDto`, `PublicBranchDto`, `PublicMarketingLocationDto`.
- `packages/shared/src/index.ts`: re-exports DTOs alongside existing enums, permissions, validation, and error contracts.

### Backend Modular Monolith (`apps/api`)
- **Tooling & Config:** `package.json` (pinned compatible versions: `express@4.21.2`, `prisma@6.19.2`, `@prisma/client@6.19.2`, `@supabase/supabase-js@2.49.4`, `zod@3.24.2`, `pino@9.6.0`, `helmet@8.1.0`, `cors@2.8.5`, `express-rate-limit@7.5.0`, `pg@8.14.1`, `vitest@3.1.1`, `supertest@7.1.0`), `tsconfig.json`, `tsup.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`.
- **Database & Migrations:**
  - `prisma/schema.prisma`: 8 foundation tables (`branches`, `marketing_locations`, `roles`, `permissions`, `role_permissions`, `audit_logs`, `idempotency_keys`, `site_settings`), 2 enums (`location_status`, `idempotency_status`), UUID PKs, `timestamptz`, exact `DECIMAL(9,6)` coordinates, explicit FK & query indexes.
  - `prisma/migrations/migration_lock.toml`
  - `prisma/migrations/20261230000001_phase02_foundation_tables/migration.sql` (including `SECURITY INVOKER` append-only trigger `prevent_audit_log_mutation()` on `audit_logs`).
  - `prisma/migrations/20261230000002_phase02_roles_and_rls/migration.sql` (`rally_api_role`, `PUBLIC`/`anon`/`authenticated` revocations, RLS enabled on all 8 tables, intentional `rally_api_role` policies with `SELECT`+`INSERT` only on `audit_logs`).
  - `prisma/seed.ts`: exports reusable `runSeed(prisma)` (1 operational demo branch, 5 canonical marketing locations, 10 roles, 34 permissions, 148 role-permission mappings, 10 `site_settings` defaults — `update: {}` preserves admin edits).
- **Config & Integrations:** `src/config/env.ts` (Zod env validation supporting both `SUPABASE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY`), `src/config/logger.ts` (Pino with secret/token/header redaction), `src/integrations/prisma.ts`, `src/integrations/supabase.ts` (lazy server-only boundary).
- **Middleware:** `src/middleware/requestId.ts`, `httpLogger.ts`, `validate.ts`, `errors.ts`, `notFound.ts`, `idempotency.ts` (`createIdempotencyMiddleware` + `purgeExpiredIdempotencyKeys`).
- **Domain Modules:**
  - `src/modules/health/{health.service,health.controller,health.router}.ts`
  - `src/modules/branches/{branches.repository,branches.service,branches.controller,branches.router}.ts`
  - `src/modules/marketing-locations/{marketing-locations.repository,marketing-locations.service,marketing-locations.controller,marketing-locations.router}.ts`
- **Entrypoints:** `src/app.ts` (testable `createApp` factory), `src/server.ts` (graceful shutdown), `src/index.ts`.
- **Automated Tests:** `tests/api.test.ts`, `tests/database-security.test.ts`, `tests/idempotency.test.ts`.

### Frontend Typed API Boundary (`apps/web`)
- `apps/web/src/lib/api/{config,client,public,index}.ts` (`apiFetch<T>`, `ApiClientError`, timeout, `Idempotency-Key`, read helpers for health/branches/marketing locations).
- `apps/web/.env.example` (template) and gitignored `apps/web/.env.local` (non-secret `NEXT_PUBLIC_*` values only).

---

## 3. Environment Variable Names (No Secret Values)

### `apps/api`
- Config: `NODE_ENV`, `PORT`, `LOG_LEVEL`, `CORS_ORIGINS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_JWKS_URL`
- Secrets (keep in gitignored `apps/api/.env` or Render/CI secrets): `DATABASE_URL` (pooled runtime `rally_api_role`), `DIRECT_URL` (direct/session-pooler migration owner), `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`), `SUPABASE_ANON_KEY` (optional fallback)

### `apps/web` (browser-safe only)
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_DEMO_MODE`

---

## 4. Database Authorization & 6-Layer RLS Verification (Correction E)

| Layer | Role / Mechanism | Verified Status |
| :--- | :--- | :--- |
| 1. Express RBAC | Primary mandatory authz layer | Phase 03 (catalog seeded in Phase 02) |
| 2. Migrations (`DIRECT_URL`) | Owner role for `prisma migrate deploy` | Verified on local PG 19 |
| 3. Runtime (`DATABASE_URL`) | `rally_api_user` inheriting `rally_api_role` (`NOLOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOBYPASSRLS`) | **Verified**: `rolsuper=false`, `rolbypassrls=false`, `CREATE TABLE` denied, `audit_logs` `UPDATE`/`DELETE` denied, allowed CRUD + RLS policies work |
| 4. Supabase Data API (PostgREST) | `anon` & `authenticated` roles | **Verified on PG 19 equivalents**: privileges revoked + RLS enabled on all 8 tables with zero permissive policies for `anon`/`authenticated`; `SELECT` throws `permission denied` |
| 5. Supabase Auth | Managed `auth` schema + JWKS | Config boundary ready; Phase 03 implements login/RBAC |
| 6. Storage & Realtime | Bucket policies & staff channels | Phase 03+ |

---

## 5. Seed Results (Idempotent Double-Run)

Executed `pnpm --filter @rally/api prisma:seed` twice on clean local PG 19:
```json
{"branches":1,"marketingLocations":5,"roles":10,"permissions":34,"rolePermissions":148,"siteSettings":10}
```
- Operational branch: `flagship-new-cairo` (`RALLY Flagship — New Cairo`, `isDemo: true`).
- Marketing locations: `zahraa-el-maadi` (`PROPOSED`), `fifth-settlement` (`OPEN`, linked to `flagship-new-cairo`), `heliopolis` (`COMING_SOON`), `zayed-october` (`PROPOSED`), `alexandria` (`PROPOSED`).
- Verified admin-edited `site_settings` (`pt_cancel_cutoff_hours` changed `12 -> 24`) is preserved across re-seed.

---

## 6. API Endpoints Implemented (`/api/v1`)

| Method | Path | Behavior |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Returns `200` (`status: ok`, `database.status: up`) or `503` (`degraded` / `down`) with zero credential/host leakage |
| `GET` | `/api/v1/branches` | Active operational branches only (`page`/`limit` Zod-validated; excludes inactive branches & private email) |
| `GET` | `/api/v1/marketing-locations` | Public showcase locations ordered by `sortOrder` (`region`/`status`/`page`/`limit` Zod-validated; safe linked branch summary) |

---

## 7. Automated Test & Build Results (Actual Outputs)

- `prisma migrate deploy` (clean PG 19): **2/2 migrations applied, exit 0**
- `pnpm --filter @rally/api prisma:seed` (run 1 & run 2): **exact identical counts, exit 0**
- `pnpm --filter @rally/api test` (Vitest 3.1.1 under `rally_api_user` on clean-slate DB owned by simulated non-superuser `supa_owner`): **3/3 files, 19/19 tests passed (3.36s)**
  - `tests/api.test.ts`: 8 passed (includes `current_user === 'rally_api_user'` proof)
  - `tests/database-security.test.ts`: 6 passed (exact 9 RLS policies, exact per-table CRUD grants, `anon`/`authenticated` privilege denial + 0-row RLS fallback)
  - `tests/idempotency.test.ts`: 5 passed (includes `current_user === 'rally_api_user'` proof)
- **Pre-Deployment Supabase Security Audit:** See [PHASE_02_SUPABASE_AUDIT.md](./PHASE_02_SUPABASE_AUDIT.md) for the complete 7-point audit, 2 Supabase PG compatibility fixes applied before remote deploy, and safe deploy/rollback runbook for `pgigibkumyxqkcjaanum`.
- `pnpm --filter @rally/api build` (`tsup`): **exit 0 (`dist/index.js 19.28 KB`, 22ms)**
- `pnpm typecheck`: **exit 0** (`@rally/shared`, `@rally/api`, `@rally/web`)
- `pnpm lint`: **exit 0** (`@rally/shared`, `@rally/api`, `@rally/web` — fixed 1 `@typescript-eslint/no-namespace` rule in `requestId.ts`)
- `pnpm build:web` (Next.js `15.5.31`): **exit 0 (16/16 static pages)**
- Legacy Vite build (`NODE_OPTIONS=--max-old-space-size=4096 npm run build`): **exit 0 (2342 modules, 1.64s)**

---

## 8. Remote Supabase Deployment Status (`pgigibkumyxqkcjaanum` — COMPLETED & HARDENED ✅)

All Phase 02 remote deployment + hardening steps completed cleanly on `AmrSamy227's Project` (`pgigibkumyxqkcjaanum`, PostgreSQL 17.12, `eu-west-1`):
1. `prisma migrate deploy` via `DIRECT_URL` (`:5432` Session Pooler): **3/3 applied & recorded** in `public._prisma_migrations` (`20261230000001_phase02_foundation_tables`, `20261230000002_phase02_roles_and_rls`, `20261230000003_phase02_security_hardening`).
2. Double `prisma:seed` via `DIRECT_URL`: identical counts (`branches: 1, marketingLocations: 5, roles: 10, permissions: 34, rolePermissions: 148, siteSettings: 10`).
3. Owner created `rally_api_user` (`LOGIN INHERIT`, `rolsuper=false`, `rolbypassrls=false`) and granted `rally_api_role`; switched `DATABASE_URL` in gitignored `apps/api/.env` to Transaction Pooler `:6543?pgbouncer=true&sslmode=require`.
4. Migration 3 hardening verified locally (PG 19, 19/19 Vitest) and remotely (PG 17.12): `prevent_audit_log_mutation()` pins `search_path=""` (Security Advisor `0011` cleared), and `public._prisma_migrations` has 0 grants for `PUBLIC`, `anon`, `authenticated`, `rally_api_role`, `rally_api_user`.
5. Live `rally_api_user` probe confirmed `SELECT` on all 8 tables, `42501: permission denied` on DDL + all forbidden writes (`branches`, `marketing_locations`, `permissions`, `site_settings`, `audit_logs` UPDATE/DELETE), and zero-residue `idempotency_keys` CRUD (`deleted=1`).
6. Live PostgREST `anon` probe returned **HTTP 401 (`42501`)** on all 5 tested tables.
7. Live Express API (`dist/index.js` on `:4010` with `sslmode=require`) returned `200` on `/health`, `/branches`, `/marketing-locations`, `400 VALIDATION_ERROR` on invalid status, and `404 NOT_FOUND` on unknown routes.
