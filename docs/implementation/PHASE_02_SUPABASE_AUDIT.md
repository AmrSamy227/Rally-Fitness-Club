# RALLY Fitness Club — Phase 02 Pre-Deployment Security & Supabase Audit

> **Status:** Local Pre-Deployment Audit **PASSED (19/19 tests)** AND Remote Supabase Deployment on **`pgigibkumyxqkcjaanum`** **COMPLETED & VERIFIED** (PostgreSQL 17.12).  
> **Database Tested (Local):** Clean-slate local PostgreSQL 19.0 database (`rally_audit_clean`) owned by simulated non-superuser `supa_owner` and queried via `rally_api_user` (`NOBYPASSRLS`).  
> **Database Deployed (Remote):** `AmrSamy227's Project` (**`pgigibkumyxqkcjaanum`**, `eu-west-1`, PostgreSQL 17.12, `ACTIVE_HEALTHY`). Unrelated MCP projects (`haydhlvfbkqiecbjjfxd`, `piwdafalbtcdmispsths`) were never modified.

---

## 8. Actual Remote Deployment Results (`pgigibkumyxqkcjaanum` — PostgreSQL 17.12)

- **Prisma Migrations (`prisma migrate deploy` via `DIRECT_URL`):** **3/3 applied & recorded** in `public._prisma_migrations` (`rolled_back_at: null`), including Migration 3 hardening (`20261230000003_phase02_security_hardening`).
- **Migration 3 Hardening Verification (`pgigibkumyxqkcjaanum`):**
  - `public.prevent_audit_log_mutation()`: `prosecdef = false` (`SECURITY INVOKER`), `proconfig = ["search_path=\"\""]`.
  - `public._prisma_migrations`: **0 grants** for `PUBLIC`, `anon`, `authenticated`, `rally_api_role`, and `rally_api_user`.
- **SSL Enforcement:** `sslmode=require` appended to local `DATABASE_URL` in gitignored `apps/api/.env`; live Prisma Express API & zero-residue probe both passed.
- **Supabase Security Advisor Findings (`get_advisors` after Migration 3):**
  - `INFO` (`0008`): `public._prisma_migrations` has RLS enabled with no policies (intentional default-deny; grants revoked).
  - `WARN` (`0011` `function_search_path_mutable`): **CLEARED ✅**
  - `WARN` (`0028`/`0029`): Supabase-managed built-in `public.rls_auto_enable()` (`SECURITY DEFINER`) is executable by `anon`/`authenticated` by default on new Supabase projects.

---

## 1. Complete 8-Table RLS Policy Matrix (`pg_policies` Verified)

RLS (`rowsecurity = true`) is enabled on **all 8** Phase 02 tables in `public`. Zero permissive policies exist for `anon`, `authenticated`, or `PUBLIC`.

| Table | Policy Name | Command | Target Role | `USING` (`qual`) | `WITH CHECK` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `audit_logs` | `rally_api_audit_logs_select` | `SELECT` | `{rally_api_role}` | `true` | — |
| `audit_logs` | `rally_api_audit_logs_insert` | `INSERT` | `{rally_api_role}` | — | `true` |
| `branches` | `rally_api_branches_select` | `SELECT` | `{rally_api_role}` | `true` | — |
| `idempotency_keys` | `rally_api_idempotency_keys_all` | `ALL` | `{rally_api_role}` | `true` | `true` |
| `marketing_locations` | `rally_api_marketing_locations_select` | `SELECT` | `{rally_api_role}` | `true` | — |
| `permissions` | `rally_api_permissions_select` | `SELECT` | `{rally_api_role}` | `true` | — |
| `role_permissions` | `rally_api_role_permissions_select` | `SELECT` | `{rally_api_role}` | `true` | — |
| `roles` | `rally_api_roles_select` | `SELECT` | `{rally_api_role}` | `true` | — |
| `site_settings` | `rally_api_site_settings_select` | `SELECT` | `{rally_api_role}` | `true` | — |

*(Verified exact 9-row match in `tests/database-security.test.ts` with `roles::text[]` assertion.)*

---

## 2. Table-by-Table SQL Grants Matrix (`information_schema.role_table_grants` Verified)

Grants were tightened strictly to **what Phase 02 runtime endpoints and middleware actually require**. Later phases add write grants via their own versioned migrations.

| Table | `rally_api_role` Grants | `anon` / `authenticated` / `PUBLIC` | Phase 02 Usage | Future Phase Grant Expansion |
| :--- | :--- | :--- | :--- | :--- |
| `branches` | `SELECT` | **None (Revoked)** | `GET /api/v1/branches` | Phase 07 Admin CRUD |
| `marketing_locations` | `SELECT` | **None (Revoked)** | `GET /api/v1/marketing-locations` | Phase 07 Admin CRUD |
| `roles` | `SELECT` | **None (Revoked)** | Catalog seeded by migration owner | Phase 03 RBAC lookup |
| `permissions` | `SELECT` | **None (Revoked)** | Catalog seeded by migration owner | Phase 03 RBAC lookup |
| `role_permissions` | `SELECT` | **None (Revoked)** | Catalog seeded by migration owner | Phase 03 RBAC lookup |
| `site_settings` | `SELECT` | **None (Revoked)** | Policy defaults | Phase 07 Admin settings update |
| `audit_logs` | `INSERT, SELECT` | **None (Revoked)** | Append-only audit trail | Remains append-only forever |
| `idempotency_keys` | `DELETE, INSERT, SELECT, UPDATE` | **None (Revoked)** | Middleware claim, replay, update, expire/cleanup | Unchanged |

*(Verified live under `rally_api_user`: `INSERT`/`UPDATE`/`DELETE` against `branches`, `marketing_locations`, `permissions`, and `site_settings` all throw `permission denied`; full CRUD succeeds on `idempotency_keys`.)*

---

## 3. Runtime Role Execution Proof (`current_user === 'rally_api_user'`)

Every API and idempotency test executed against the **restricted runtime connection**, NOT the owner role:
- `tests/api.test.ts`: asserts `SELECT current_user` returns `'rally_api_user'`, then verifies `/api/v1/health`, `/api/v1/branches`, and `/api/v1/marketing-locations` (8/8 passed).
- `tests/idempotency.test.ts`: asserts `SELECT current_user` returns `'rally_api_user'`, then verifies duplicate replay, payload mismatch `409`, 5-way concurrent race (executed strictly once), and `purgeExpiredIdempotencyKeys()` (5/5 passed).

---

## 4. `audit_logs` Append-Only Proof (3 Independent Layers)

1. **SQL Privileges:** `rally_api_role` has ONLY `SELECT, INSERT` — `UPDATE`/`DELETE` throw `permission denied`.
2. **RLS Policies:** `audit_logs` has ONLY `FOR SELECT` and `FOR INSERT` policies — no `UPDATE` or `DELETE` policy.
3. **Database Trigger (`SECURITY INVOKER`):** `trg_audit_logs_append_only` calls `public.prevent_audit_log_mutation()` and rejects `UPDATE`/`DELETE` with `insufficient_privilege` even when executed by the privileged owner role (`supa_owner`).

---

## 5. Role Attributes & Defense-in-Depth (`pg_roles` Verified)

| Role | `rolsuper` | `rolinherit` | `rolcreaterole` | `rolcreatedb` | `rolcanlogin` | `rolreplication` | `rolbypassrls` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `anon` | `false` | `true` | `false` | `false` | `false` | `false` | `false` |
| `authenticated` | `false` | `true` | `false` | `false` | `false` | `false` | `false` |
| `rally_api_role` | `false` | `false` | `false` | `false` | `false` | `false` | `false` |
| `rally_api_user` | `false` | `true` | `false` | `false` | `true` | `false` | `false` |
| `supa_owner` *(sim)* | `false` | `true` | `true` | `true` | `true` | `false` | `true` |

Verified under `rally_api_user`:
- `CREATE TABLE public.should_fail_ddl (id int)` → rejected (`permission denied`).
- `anon` & `authenticated` **Layer A (privileges)**: `SELECT` on all 8 tables throws `permission denied`.
- `anon` & `authenticated` **Layer B (RLS fallback inside rolled-back TX)**: even if `SELECT` were accidentally granted (`GRANT SELECT ON public.branches TO anon`), querying `public.branches` returns **0 rows** because no permissive RLS policy exists for `anon` or `authenticated`.

---

## 6. Supabase PostgreSQL 15/17 Compatibility Audit (2 Fixes Applied)

During this pre-deployment audit, two hosted-Supabase compatibility improvements were caught and fixed before touching any remote DB:

1. **Removed `CREATE EXTENSION IF NOT EXISTS "pgcrypto";`** from `20261230000001_phase02_foundation_tables/migration.sql` — `gen_random_uuid()` is core built-in PostgreSQL 13+ (`pg_catalog`), eliminating any conflict with Supabase's `extensions` schema under non-superuser `postgres`.
2. **Simplified `rally_api_role` creation** in `20261230000002_phase02_roles_and_rls/migration.sql` to non-superuser-safe `CREATE ROLE rally_api_role NOLOGIN NOINHERIT;` (removing superuser-sensitive explicit attribute flags on `CREATE/ALTER ROLE` while keeping all privileged flags `false` by PostgreSQL default).

Both migrations were re-applied from scratch onto an empty DB (`rally_audit_clean`) owned by the simulated non-superuser `supa_owner` (`NOSUPERUSER CREATEDB CREATEROLE BYPASSRLS`) and passed all 19/19 tests.

---

## 7. Safe Deployment & Rollback Runbook for `pgigibkumyxqkcjaanum`

> **Target Project ONLY:** `AmrSamy227's Project` — Project Ref **`pgigibkumyxqkcjaanum`**  
> **NEVER** paste DB passwords or `SUPABASE_SECRET_KEY` into chat, Git, or frontend env files.

### Step A — Pre-Flight Verification
1. Verify you are configuring `pgigibkumyxqkcjaanum` in Supabase Dashboard (`https://supabase.com/dashboard/project/pgigibkumyxqkcjaanum`).
2. Confirm `public` schema has no conflicting tables in Table Editor / SQL Editor:
   ```sql
   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
   ```

### Step B — Configure Local `apps/api/.env` (Gitignored)
Copy `apps/api/.env.example` to `apps/api/.env` and fill locally:
- `DIRECT_URL`: `postgresql://postgres.pgigibkumyxqkcjaanum:[YOUR-DB-PASSWORD]@aws-1-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require` *(IPv4 Session Pooler — recommended for Prisma migrations)*
- `SUPABASE_SECRET_KEY`: from [API Keys Settings](https://supabase.com/dashboard/project/pgigibkumyxqkcjaanum/settings/api-keys)
- Leave `DATABASE_URL` empty until Step D creates `rally_api_user`.

### Step C — Apply Migrations & Seed (ONLY after user approval)
```bash
pnpm --filter @rally/api prisma:migrate:deploy
pnpm --filter @rally/api prisma:seed
pnpm --filter @rally/api prisma:seed   # Verify idempotency (identical counts)
```
Expected counts: `{"branches":1,"marketingLocations":5,"roles":10,"permissions":34,"rolePermissions":148,"siteSettings":10}`.

### Step D — Provision Restricted Login User in Supabase SQL Editor
Replace `<STRONG_PASSWORD>` locally inside the Supabase SQL Editor (do not commit):
```sql
CREATE ROLE rally_api_user LOGIN PASSWORD '<STRONG_PASSWORD>' INHERIT;
GRANT rally_api_role TO rally_api_user;
```
Then set `DATABASE_URL` in `apps/api/.env` (Transaction Pooler, PgBouncer-safe):
```text
DATABASE_URL="postgresql://rally_api_user.pgigibkumyxqkcjaanum:[STRONG_PASSWORD]@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require"
```

### Step E — Post-Deploy Verification
1. Run `pnpm --filter @rally/api test` (or `curl http://localhost:4000/api/v1/health`, `/api/v1/branches`, `/api/v1/marketing-locations`).
2. Confirm `pg_policies`, `role_table_grants`, and `pg_roles` match Sections 1, 2, and 5 above.
3. Run Supabase Security Advisor in the Dashboard (confirm zero exposed `public` table warnings for Phase 02 tables).

### Step F — Clean Rollback (If Ever Needed Before Phase 03)
```sql
DROP TABLE IF EXISTS public.role_permissions, public.permissions, public.roles,
  public.marketing_locations, public.audit_logs, public.idempotency_keys,
  public.site_settings, public.branches CASCADE;
DROP FUNCTION IF EXISTS public.prevent_audit_log_mutation();
DROP TYPE IF EXISTS public.location_status, public.idempotency_status;
DROP ROLE IF EXISTS rally_api_user;
DROP ROLE IF EXISTS rally_api_role;
DROP TABLE IF EXISTS public._prisma_migrations;
```
