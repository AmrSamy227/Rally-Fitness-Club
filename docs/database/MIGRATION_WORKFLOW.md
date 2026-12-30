# RALLY Fitness Club — Permanent Verified Migration Workflow

This document defines the mandatory, verification-first database migration lifecycle for **RALLY Fitness Club** (`apps/api/prisma` → Supabase PostgreSQL 17).

**Core Lifecycle:**
> **Create → Validate → Test Locally → Review Safety → Deploy to Supabase → Verify Remotely → Document → Commit & Push**

---

## 1. Available Commands (Root `package.json`)

| Command | Purpose |
| :--- | :--- |
| `pnpm db:migrate:check` | Validates `schema.prisma`, scans all `migration.sql` files for PG 17 compatibility and destructive/security-weakening SQL. |
| `pnpm db:migrate:local` | Runs `check`, `prisma generate`, `prisma migrate deploy`, and runs `prisma:seed` twice to prove idempotency against local PostgreSQL. |
| `pnpm db:migrate:verify` | Runs `check`, `pnpm typecheck`, full Vitest suite (`pnpm --filter @rally/api test`), `pnpm lint`, `pnpm build:api`, and `pnpm build:web`. |
| `pnpm db:migrate:remote` | Enforces all safety & Git gates, checks remote `_prisma_migrations` history, runs `prisma migrate deploy`, and verifies RLS & policies remotely. |

---

## 2. Automatic Deployment Safety Gates

A verified migration may be deployed to Supabase Remote automatically **only when all of the following pass**:
1. Target project is the verified RALLY Supabase project (`pgigibkumyxqkcjaanum`), never `localhost` for `db:migrate:remote`.
2. Active Git branch is an approved feature branch (never `main` directly) and `apps/api/prisma/` has **zero uncommitted changes**.
3. `pnpm db:migrate:verify` passes completely (`typecheck`, full Vitest suite including `database-security.test.ts`, `lint`, `build:api`, `build:web`).
4. SQL static scan confirms PostgreSQL 17 compatibility (no `pgcrypto`, no PG 18-only `WITHOUT OVERLAPS` / `uuidv7()`).
5. Remote `_prisma_migrations` history has no failed/unfinished entries and no unexpected migrations absent from the repository.
6. Every public app table has `rowsecurity = true` and every policy is scoped strictly `TO rally_api_role` (`0` broad grants to `PUBLIC`, `anon`, or `authenticated`).
7. A valid recovery point / pre-deployment `pg_dump` backup exists.

---

## 3. Operations That ALWAYS Require Explicit Human Approval

`scripts/database/migrate-workflow.mjs` **automatically blocks** any migration containing:
- `DROP TABLE`
- `DROP COLUMN`
- `TRUNCATE`
- `DELETE FROM`
- `DISABLE ROW LEVEL SECURITY`
- `DROP POLICY`
- `GRANT ... TO PUBLIC | anon | authenticated`
- Migration history repairs, `db reset`, or `--include-all` overrides.

If any of these appear, execution **stops immediately** and requires explicit approval.

---

## 4. Credential Handling & Supabase Key Audit

- **No secrets in Git or scripts**: Connection strings (`DIRECT_URL`, `DATABASE_URL`) are read from gitignored `apps/api/.env` locally or GitHub Actions Secrets (`SUPABASE_DIRECT_URL`, `SUPABASE_DATABASE_URL`) in CI.
- **Supabase Admin Keys**:
  - `apps/api/src/integrations/supabase.ts` uses `SUPABASE_SECRET_KEY` (already rotated and verified against `pgigibkumyxqkcjaanum`), with `SUPABASE_SERVICE_ROLE_KEY` retained **only** as a legacy fallback when `SUPABASE_SECRET_KEY` is unset.
  - `apps/web` never references any admin/service-role key.
  - **Safe Future Cleanup**: Removing `SUPABASE_SERVICE_ROLE_KEY` from local `.env` is separate from revoking the legacy JWT key in Supabase Dashboard. Before revoking the legacy key in Supabase Dashboard, confirm no other deployment environment or external service still depends on it.

---

## 5. CI/CD Integration

`.github/workflows/database-migrations.yml` runs on every PR/push touching `apps/api/prisma/**` or `scripts/database/**`:
1. Runs `pnpm db:migrate:check` + `prisma validate`.
2. Boots a **PostgreSQL 17** service container matching Supabase `17.12`, deploys all migrations, runs `prisma:seed` twice, and runs the full `@rally/api` Vitest suite + `typecheck` + `lint`.
3. Remote auto-deploy job runs **only** on push when `vars.ENABLE_AUTO_MIGRATE == 'true'` and `secrets.SUPABASE_DIRECT_URL` is configured, enforcing `pnpm db:migrate:remote` gates.
