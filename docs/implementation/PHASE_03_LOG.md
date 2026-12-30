# Phase 03 Implementation Log — Authentication, Guest Identity & Multi-Role RBAC

- **Branch**: `phase-03/auth-identity-rbac` (branched from `45e4587`)
- **Status**: **Deployed & Verified on Remote Supabase PG 17.12 (`pgigibkumyxqkcjaanum`) ✅**
- **Remote Supabase (`pgigibkumyxqkcjaanum`, PG 17.12, `eu-west-1`)**: Migration 4 applied via canonical `prisma migrate deploy` (`DIRECT_URL`). Schema, 12-table / 19-policy RLS matrix, runtime privileges, PostgREST `401` denial, live ES256 JWKS verification, and Guest → Member Claim flow all verified live.

---

## 1. Scope Implemented

### Shared Contracts (`packages/shared`)
- [enums.ts](file:///d:/amr/Rally/packages/shared/src/enums.ts): added `MEMBER_STATUSES`, `STAFF_STATUSES`.
- [dto.ts](file:///d:/amr/Rally/packages/shared/src/dto.ts): added `MemberProfileDto`, `StaffOverrideDto`, `RoleWithPermissionsDto`, `StaffProfileDto`, `AuthMeDto`, `ProvisionalGuestResultDto`.
- [validation.ts](file:///d:/amr/Rally/packages/shared/src/validation.ts): added `provisionalGuestSchema`, `onboardingCompleteSchema`, `claimProvisionalSchema`, `updateOwnMemberProfileSchema`, `staffOverrideInputSchema`, `createStaffSchema`, `updateStaffSchema`.

### Database Schema & Migration 4 (`apps/api/prisma/`)
- [schema.prisma](file:///d:/amr/Rally/apps/api/prisma/schema.prisma): added enums `IdentityStatus`, `MemberStatus`, `StaffStatus`, `TrainingMode`, `OverrideEffect` and models `MemberProfile`, `StaffProfile`, `StaffRole`, `StaffPermissionOverride`.
- [migration.sql](file:///d:/amr/Rally/apps/api/prisma/migrations/20261230000004_phase03_identity_and_rbac/migration.sql): creates 5 enums, 4 tables, indexes, FKs, revokes `PUBLIC`/`anon`/`authenticated`, enables RLS on all 4 new tables, grants minimal CRUD to `rally_api_role`, and adds 10 explicit RLS policies scoped strictly `TO rally_api_role`.

#### Complete 12-Table / 19-Policy RLS Matrix (Phases 02 + 03)

| Table | `rally_api_role` Grants | `anon` / `authenticated` | Explicit RLS Policies (`TO rally_api_role`) |
| --- | --- | --- | --- |
| `branches` | `SELECT` | Denied (0 grants + RLS) | `rally_api_branches_select` (`SELECT`) |
| `marketing_locations` | `SELECT` | Denied (0 grants + RLS) | `rally_api_marketing_locations_select` (`SELECT`) |
| `roles` | `SELECT` | Denied (0 grants + RLS) | `rally_api_roles_select` (`SELECT`) |
| `permissions` | `SELECT` | Denied (0 grants + RLS) | `rally_api_permissions_select` (`SELECT`) |
| `role_permissions` | `SELECT` | Denied (0 grants + RLS) | `rally_api_role_permissions_select` (`SELECT`) |
| `site_settings` | `SELECT` | Denied (0 grants + RLS) | `rally_api_site_settings_select` (`SELECT`) |
| `audit_logs` | `SELECT, INSERT` (append-only trigger) | Denied (0 grants + RLS) | `rally_api_audit_logs_select`, `rally_api_audit_logs_insert` |
| `idempotency_keys` | `SELECT, INSERT, UPDATE, DELETE` | Denied (0 grants + RLS) | `rally_api_idempotency_keys_all` (`ALL`) |
| `member_profiles` | `SELECT, INSERT, UPDATE` (**no DELETE**) | Denied (0 grants + RLS) | `rally_api_member_profiles_select`, `_insert`, `_update` |
| `staff_profiles` | `SELECT, INSERT, UPDATE` (**no DELETE**) | Denied (0 grants + RLS) | `rally_api_staff_profiles_select`, `_insert`, `_update` |
| `staff_roles` | `SELECT, INSERT, DELETE` | Denied (0 grants + RLS) | `rally_api_staff_roles_select`, `_insert`, `_delete` |
| `staff_permission_overrides` | `SELECT, INSERT, UPDATE, DELETE` | Denied (0 grants + RLS) | `rally_api_staff_permission_overrides_all` (`ALL`) |

### Backend API (`apps/api/src/`)
- [jwt.ts](file:///d:/amr/Rally/apps/api/src/integrations/jwt.ts): `createJwksTokenVerifier(env)` via `jose` `createRemoteJWKSet`, verifying issuer + signature and ignoring `user_metadata` completely.
- [auth.ts](file:///d:/amr/Rally/apps/api/src/middleware/auth.ts): `createRequireAuth`, `requireVerifiedEmail`, `requirePermission`, `requireMember` with live DB status checks, M2M `staff_roles` union, and `DENY`-always-wins override resolution. **Real GoTrue Fix**: because Supabase GoTrue ES256 access tokens omit top-level `email_verified` / `email_confirmed_at` claims (exposing `email_verified` only inside untrusted `user_metadata`), `createRequireAuth` falls back to authoritative `supabaseAdmin.auth.admin.getUserById()` (`user.email_confirmed_at`) whenever `verified.emailVerified` is not explicitly `true` at the JWT top level (fails closed if lookup fails).
- [audit.service.ts](file:///d:/amr/Rally/apps/api/src/modules/audit/audit.service.ts): `recordAuditLog` using minimal `AuditLogWriter` structural type.
- [validate.ts](file:///d:/amr/Rally/apps/api/src/middleware/validate.ts): hardened to `ParseableSchema` / `isZodErrorLike` after catching a cross-version `zod` mismatch (`@rally/shared` resolved `3.25.76` while `@rally/api` resolved `3.24.2`) that caused `tsc` OOM and would have broken `instanceof ZodError` at runtime.
- Identity module (`apps/api/src/modules/identity/`):
  - `GET /api/v1/auth/me`
  - `POST /api/v1/auth/onboarding/complete` (verified email required)
  - `POST /api/v1/auth/claim-provisional` (verified email required)
  - `POST /api/v1/identity/provisional` (rate-limited Correction A guest endpoint; returns `409 SIGN_IN_REQUIRED` with zero profile leakage for existing verified/linked accounts)
  - `GET /api/v1/members/me`, `PATCH /api/v1/members/me` (self-scope only)
- Staff admin module (`apps/api/src/modules/staff/`):
  - `GET /api/v1/admin/roles`
  - `GET /api/v1/admin/staff`
  - `POST /api/v1/admin/staff`
  - `PATCH /api/v1/admin/staff/:id` (anti-escalation: non-owners blocked from `OWNER_SUPER_ADMIN`, modifying owners, or removing own `DENY` overrides; best-effort Supabase Admin global `signOut` on offboarding/suspension)
- [app.ts](file:///d:/amr/Rally/apps/api/src/app.ts) & [server.ts](file:///d:/amr/Rally/apps/api/src/server.ts): wired all Phase 03 routers cleanly with optional injectable `verifyToken` & `supabaseAdmin`.

### Frontend Auth & Protected Shell (`apps/web/src/`)
- [browser.ts](file:///d:/amr/Rally/apps/web/src/lib/supabase/browser.ts) & [server.ts](file:///d:/amr/Rally/apps/web/src/lib/supabase/server.ts): `@supabase/ssr` helpers reading **only** `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- [middleware.ts](file:///d:/amr/Rally/apps/web/src/middleware.ts): validates session via `supabase.auth.getUser()` and redirects unauthenticated requests on `/portal/:path*`, `/admin/:path*`, `/reception/:path*`, `/trainer/:path*` to `/auth/login?next=<path>`. Public marketing routes remain untouched.
- Auth UI routes:
  - [layout.tsx](file:///d:/amr/Rally/apps/web/src/app/auth/layout.tsx)
  - [route.ts](file:///d:/amr/Rally/apps/web/src/app/auth/callback/route.ts) (PKCE code exchange with open-redirect protection — relative single-slash paths only)
  - [login/page.tsx](file:///d:/amr/Rally/apps/web/src/app/auth/login/page.tsx) (email/password + Google OAuth)
  - [register/page.tsx](file:///d:/amr/Rally/apps/web/src/app/auth/register/page.tsx) (sign-up + email confirmation state)
  - [forgot-password/page.tsx](file:///d:/amr/Rally/apps/web/src/app/auth/forgot-password/page.tsx)
  - [set-password/page.tsx](file:///d:/amr/Rally/apps/web/src/app/auth/set-password/page.tsx) (invite/recovery password update)
- Minimal identity shell:
  - [portal/page.tsx](file:///d:/amr/Rally/apps/web/src/app/portal/page.tsx) (SSR `getUser()` guard)
  - [portal/PortalClient.tsx](file:///d:/amr/Rally/apps/web/src/app/portal/PortalClient.tsx) (live `GET /api/v1/auth/me` via `apiFetch` + Sign Out; zero fake KPIs or Phase 04+ modules)

---

## 2. Security Controls Verified Locally

1. **JWKS verification (`jose`)**: end-to-end RS256 remote JWKS verification rejects missing, bogus, and expired JWTs with `401 UNAUTHORIZED`.
2. **`user_metadata` spoof ignored**: JWT carrying `user_metadata: { role: 'OWNER_SUPER_ADMIN', roles: ['OWNER_SUPER_ADMIN'] }` resolved to `['MEMBER']` with zero permissions and received `403 FORBIDDEN` on `/api/v1/admin/roles`.
3. **Multi-role union + `DENY` wins**: `RECEPTIONIST` + `STORE_EMPLOYEE` granted both `reception:checkin` and `pos:sell`; adding a `DENY` override on `pos:sell` immediately returned `403` while keeping `reception:checkin` at `200`.
4. **Immediate offboarding block**: `OFFBOARDED` staff presenting a valid unexpired JWT immediately received `403 FORBIDDEN`.
5. **Anti-escalation**: `ADMIN` blocked (`403`) from assigning `OWNER_SUPER_ADMIN`, modifying owner profiles, or removing own `DENY` overrides.
6. **Correction A guest identity**: `POST /api/v1/identity/provisional` creates `PROVISIONAL` (`authUserId = null`), reuses existing unlinked `PROVISIONAL`, and returns `409 SIGN_IN_REQUIRED` on verified email with zero profile leak.
7. **Verified-email claim & self-scope**: unverified JWT claim rejected (`403`); verified claim links `authUserId` and flips to `VERIFIED`; repeat claim returns own profile; `GET`/`PATCH /api/v1/members/me` updates allowed self fields only.
8. **Append-only audit trail**: security mutations (`staff:updated`, `identity:provisional_claimed`, `member:profile_updated_self`) verified in `audit_logs`.
9. **Least-privilege DB grants & RLS**: `rally_api_user` has `SELECT` on all 12 tables, zero `DELETE` on `member_profiles`/`staff_profiles`, zero `DDL`; `anon`/`authenticated` denied by both missing privileges and 0-row RLS fallback across all 12 tables / 19 policies.

---

## 3. Exact Local Verification Results

- **Database**: Local PostgreSQL 19 (`127.0.0.1:55432`, `rally_audit_clean`), stopped cleanly after runs.
- **Migrations**: `4/4` applied cleanly (`20261230000004_phase03_identity_and_rbac`).
- **Double Seed Idempotency**:
  - Run #1: `{"branches":1,"marketingLocations":5,"roles":10,"permissions":34,"rolePermissions":148,"siteSettings":10}`
  - Run #2: `{"branches":1,"marketingLocations":5,"roles":10,"permissions":34,"rolePermissions":148,"siteSettings":10}`
- **Vitest (`apps/api`, running as `rally_api_user`)**: **4/4 files, 26/26 passed**:
  - `tests/auth-rbac.test.ts`: **7/7 passed** (524ms)
  - `tests/database-security.test.ts`: **6/6 passed** (1178ms)
  - `tests/api.test.ts`: **8/8 passed** (342ms)
  - `tests/idempotency.test.ts`: **5/5 passed** (542ms)
- **Builds & Static Checks (all Exit 0)**:
  - `pnpm --filter @rally/api build` (`tsup`): **75ms**
  - `pnpm typecheck` (`shared`, `api`, `web`): **Exit 0**
  - `pnpm lint` (`shared`, `api`, `web`): **Exit 0**
  - `pnpm build:web` (Next.js 15.5.31): **21/21 routes + Middleware compiled**
  - Legacy Vite build (`npm run build` w/ `NODE_OPTIONS=--max-old-space-size=4096`): **built in 2.41s**

---

## 4. Environment Variable Names Required (Values Never Committed)

- **Web (`apps/web/.env.local`)**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_API_URL`
- **API (`apps/api/.env`)**: `DATABASE_URL` (`rally_api_user`, `:6543?pgbouncer=true&sslmode=require`), `DIRECT_URL` (owner session pooler for migrations only), `SUPABASE_URL`, `SUPABASE_JWKS_URL`, `SUPABASE_SECRET_KEY` (optional, enables global sign-out on offboarding)

---

## 5. Remote Supabase Deployment & Live Verification (`pgigibkumyxqkcjaanum`, PG 17.12)

### Applied via Canonical Prisma CLI (`DIRECT_URL`, port `5432`)
- Target verified pre-deploy (`DIRECT_URL` owner on `:5432`, `DATABASE_URL` `rally_api_user.pgigibkumyxqkcjaanum` on `:6543?pgbouncer=true&sslmode=require`, `SUPABASE_URL` & `SUPABASE_JWKS_URL` matching `pgigibkumyxqkcjaanum`).
- `pnpm --filter @rally/api prisma:migrate:deploy` applied `20261230000004_phase03_identity_and_rbac` cleanly (**4/4 migrations** in `_prisma_migrations`).
- Existing Phase 02 rows untouched: `branches=1`, `marketing_locations=5`, `roles=10`, `permissions=34`, `role_permissions=148`, `site_settings=10`.

### Remote Schema, RLS Matrix & Security Advisor
- **12/12 `public` tables** confirmed with `rowsecurity = true`.
- **Exact 19 policies** in `pg_policies` (`schemaname = 'public'`), every policy scoped strictly to `roles = ["rally_api_role"]`.
- `rally_api_role` & `rally_api_user`: `rolsuper=false`, `rolcreatedb=false`, `rolcreaterole=false`, `rolbypassrls=false`.
- `PUBLIC`, `anon`, `authenticated`: **0 table grants** (`[]`) across all `public` tables and `_prisma_migrations`.
- Security Advisor (`get_advisors`): **0 new findings** introduced by Migration 4 (only baseline `INFO 0008` on default-deny `_prisma_migrations` and Supabase-managed built-in `0028`/`0029` on `public.rls_auto_enable()`).

### Non-Destructive Runtime Role (`rally_api_user`) & PostgREST Probes
- `current_user = rally_api_user`, `SELECT` succeeded on all **12 tables**.
- **11/11 forbidden statements denied (`42501`)**: DDL `CREATE TABLE`, `INSERT`/`UPDATE`/`DELETE` on `branches`, `UPDATE` on `marketing_locations`, `INSERT` on `permissions`, `UPDATE` on `site_settings`, `UPDATE`/`DELETE` on `audit_logs`, and **`DELETE` on `member_profiles` & `staff_profiles`**.
- **4/4 PostgREST `anon` probes** on new Phase 03 tables returned **`HTTP 401` (`42501`)** with zero rows.

### Live Supabase Auth / ES256 JWKS & Guest-to-Member Probe (Synthetic `@rally-probe.invalid`)
- Real JWKS endpoint (`https://pgigibkumyxqkcjaanum.supabase.co/auth/v1/.well-known/jwks.json`) returned `HTTP 200` with **`ES256` (P-256 EC)** public key.
- **Bug caught & fixed during live probe**: GoTrue's real ES256 access token payload keys were `["aal","amr","app_metadata","aud","email","exp","iat","is_anonymous","iss","phone","role","session_id","sub","user_metadata"]` — no top-level `email_verified` or `email_confirmed_at`. Added authoritative server-side `getUserById()` fallback in `requireAuth` (never trusting `user_metadata`), rebuilt `apps/api`, re-ran local PG 19 Vitest (**26/26 passed**), and re-ran full builds (**all Exit 0**).
- Live probe results after fix (against compiled `apps/api/dist/index.js` + real `rally_api_user` DB + real `pgigibkumyxqkcjaanum` JWKS):
  - `POST /api/v1/identity/provisional` (new guest): **`201`** (`PROVISIONAL`).
  - `POST /api/v1/identity/provisional` (repeat email, uppercase): **`200`** (`reusedExisting: true`, same `memberId`).
  - Unconfirmed `signInWithPassword`: **blocked by GoTrue** (`Email not confirmed`).
  - Confirmed real ES256 JWT → `GET /api/v1/auth/me`: **`200`** (`emailVerified: true`, `roles: []`, spoofed `user_metadata.role = "OWNER_SUPER_ADMIN"` completely ignored).
  - `POST /api/v1/auth/claim-provisional`: **`200`** (`identityStatus: "VERIFIED"`, `authUserId` linked, same `memberId`).
  - `POST /api/v1/identity/provisional` after verification: **`409 SIGN_IN_REQUIRED`** (zero profile leak).
  - `GET`/`PATCH /api/v1/members/me`: **`200`/`200`** (`trainingMode: "WITH_TRAINER"` persisted).
  - `GET /api/v1/admin/roles` with spoofed `user_metadata`: **`403 FORBIDDEN`**.
  - `admin.generateLink({ type: 'recovery' })`: **`OK`**.
  - **Cleanup verified**: synthetic Auth user deleted, synthetic `member_profiles` row deleted (**`member_profiles = 0`**, `staff_profiles = 0`). `audit_logs = 6` (immutable append-only records created by the 2 live probe runs; proves append-only protection on PG 17.12).

### Verified Live vs. Not Yet Manually Tested (Provider / Browser Flows)
- **Verified Live**: Migration 4 DDL on PG 17.12, 12-table / 19-policy RLS matrix, `rally_api_user` least-privilege enforcement, PostgREST `anon` `401` denial, live ES256 JWKS verification, `user_metadata` spoof rejection, authoritative `email_confirmed_at` check, Guest → Member Claim, `409 SIGN_IN_REQUIRED` anti-takeover, self-scope `/members/me`, GoTrue recovery link generation.
- **Not Yet Manually Tested in Browser / External Providers**:
  - Interactive **Google OAuth** browser consent & `/auth/callback` round-trip (requires Google OAuth client credentials configured in Supabase Auth Dashboard).
  - Real **SMTP email delivery** for sign-up confirmation, password recovery, and staff invite emails clicking through to `/auth/set-password`.
  - Complete end-to-end **Member Portal** user journey across memberships, payments, and subscriptions (queued for Phases 04–05).

---

## 6. Follow-Up Note
- **Minor cleanup recommendation**: Align `zod` version across `packages/shared` and `apps/api` in a dedicated lockfile maintenance step so only one copy of `zod` installs across the monorepo (runtime and `tsc` are already safe via `validate.ts`'s `ParseableSchema` / `isZodErrorLike`).
