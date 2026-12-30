# Phase 04.1 — Final Integration, Hardening & Readiness Audit

- **Branch**: `phase-04/membership-payment` (continuing from `2343568`)
- **Purpose**: Close integration gaps between backend APIs, payment lifecycle, and Next.js frontend, expand automated E2E coverage, audit Migration 5 SQL compatibility with Supabase PostgreSQL `17.12`, and document exact readiness before remote deployment or starting Phase 05.
- **Remote Supabase (`pgigibkumyxqkcjaanum`, PG 17.12)**: **UNTOUCHED** — Migration 5 awaits explicit approval.

---

## 1. Real Bugs & Gaps Found and Fixed in Phase 04.1

1. **Signed-in verified user without existing `MemberProfile` couldn't check out**:
   - Previously `checkoutSubscription` threw `401` if a verified Supabase user had `auth.member === null` and did not send `guest`.
   - **Fix** (`6a15ccf`): [memberships.service.ts](file:///d:/amr/Rally/apps/api/src/modules/memberships/memberships.service.ts) now checks `auth.emailVerified` (`403` if unverified) and auto-runs `completeOnboarding()` to create/link their `VERIFIED` `MemberProfile` cleanly.
2. **`/api/v1` base URL double-prefix risk**:
   - Local `apps/web/.env.local` sets `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`, whereas `PortalClient.tsx` called `apiFetch('/api/v1/auth/me')`.
   - **Fix** (`6a15ccf`): Added `fetchAuthMe`, `claimProvisionalRemote`, and `pollPaymentStatusRemote` inside [memberships.ts](file:///d:/amr/Rally/apps/web/src/lib/api/memberships.ts) using `resolveApiV1Base()` so `/api/v1` is never double-prefixed.
3. **Checkout confirmation relied on mutation response instead of read-only status poll**:
   - **Fix** (`6a15ccf`): [CheckoutClient.tsx](file:///d:/amr/Rally/apps/web/src/app/(public)/memberships/checkout/CheckoutClient.tsx) now calls `GET /api/v1/payments/:id/status` after `mock-complete` and renders distinct states for `SUCCEEDED`, `PENDING_VERIFICATION`, `FAILED`, and `CANCELLED` (with a `Start new checkout` retry action).
4. **No self-service Guest Claim button in `/portal`**:
   - **Fix** (`6a15ccf`): [PortalClient.tsx](file:///d:/amr/Rally/apps/web/src/app/portal/PortalClient.tsx) now renders **Claim Guest Membership** for verified users with no linked `MemberProfile` yet, refreshing live `subscriptions/me` and `payments/me` immediately upon claim.

---

## 2. Automated E2E Coverage (Local PG 19 — 6/6 Suites, 37/37 Passed)

New tests added in commit `540b11c`:
- **`payments-integrity.test.ts` (6/6)**:
  - Added idempotent checkout replay (`idempotency-replayed: true`, identical `subscription.id` & `payment.id`, double `mock-complete` safe).
  - Added full 100% refund E2E (`payment.status = REFUNDED`, `subscription.status = REFUNDED`, `refundedAt` set, `validateAccessEntitlement` immediately returns `allowed: false`).
  - Added signed-in verified user without pre-existing `MemberProfile` E2E (`checkout` → `VERIFIED` profile auto-created → read-only poll stays `PENDING` → `mock-complete SUCCEEDED` → `/subscriptions/me` & `/payments/me` show live `ACTIVE` + `isSimulated: true`).
- **`membership-engine.test.ts` (5/5)**:
  - Added DB constraint test verifying `uniq_active_time_subscription_per_member` rejects a conflicting second `ACTIVE` `TIME_BASED` subscription.
  - Added `DOWNGRADE` (`Stride -> Pace`) creating `SCHEDULED` at `current.endsAt`, admin `CANCEL` revoking access immediately (`cancelledAt` set), and `runLifecycleSweep` promoting the queued downgrade to `ACTIVE` cleanly once the earlier queued renewal is cleared.
- **`database-security.test.ts` (6/6)**:
  - Added check proving `runSeed()` NEVER overwrites admin-edited `membership_plan_terms.price_egp` (`Pace 1m` edited to `1111.00`, re-seeded, preserved, then restored to `900.00`).

---

## 3. Live Local Full-Stack Verification (`localhost:3000` ↔ `localhost:4000/api/v1` ↔ PG 19)

### Verified Live via HTTP / SSR / API (Exit 0, synthetic test rows cleaned up)
- `GET http://localhost:3000/memberships` → `HTTP 200` (`81,143` bytes)
- `GET http://localhost:3000/memberships/checkout` → `HTTP 200` (`53,803` bytes)
- `GET http://localhost:3000/offers` → `HTTP 200` (`78,993` bytes)
- `GET http://localhost:3000/auth/login` → `HTTP 200` (`13,634` bytes)
- `GET http://localhost:3000/portal` (unauthenticated) → `HTTP 307` → `/auth/login?next=%2Fportal`
- `GET /api/v1/membership-plans` (with `Origin: http://localhost:3000`) → `HTTP 200`, CORS echoed `http://localhost:3000`, `codes = ['pace','stride','sprint']` (all 5 `DRAFT` templates hidden)
- `GET /api/v1/branches` → `HTTP 200`, `count = 1`, `code = flagship-new-cairo`
- `GET /api/v1/promotions/active` → `HTTP 200`, `count = 10`
- `POST /api/v1/promotions/validate` (`STUDENT20` on `stride/3m`) → `HTTP 200`, `discountEgp = "750.00"`, `finalAmountEgp = "3000.00"`
- `POST /api/v1/subscriptions/checkout` (Guest `STRIDE 3m` + `STUDENT20` + `MOCK_SANDBOX`) → `HTTP 201`, `PROVISIONAL`, `PAY-20261230-D5644B3A`, `payableEgp = "3000.00"`, `subStatus = "PENDING_PAYMENT"`, `isSimulated = true`
- `GET /api/v1/payments/:id/status` (before payment) → **`PENDING`** (never activates)
- `POST /api/v1/payments/:id/mock-complete` (`SUCCEEDED`) → `HTTP 200`
- `GET /api/v1/payments/:id/status` (after payment) → **`SUCCEEDED`**, `isSimulated = true`
- Direct PostgreSQL read: `subscriptions.status = 'ACTIVE'`

### Interactive Chrome E2E Verification (Passed)
- **Bug Caught & Fixed by Real Browser Preflight**: The first interactive Chrome run caught a CORS preflight failure on `POST /api/v1/payments/:id/mock-complete` (`Request header field x-checkout-token is not allowed by Access-Control-Allow-Headers in preflight response`). Fixed in `apps/api/src/app.ts` by adding `'X-Checkout-Token'` to `cors({ allowedHeaders })`, rebuilt, and restarted `:4000`.
- **Clean Chrome Re-Test Results (`http://localhost:3000` + `http://localhost:4000` + PG 19)**:
  - `/memberships`: `LIVE CATALOG · DEMO PRICES` badge visible; `PACE`, `STRIDE`, `SPRINT` plans visible (no draft products); billing term switching (`1 month`, `3 months`, `12 months`) updates all prices; all 19 benefits and 4 add-ons visible.
  - `/memberships/checkout?plan=stride&term=3m`: Branch `RALLY Flagship — New Cairo (Demo)` and `DEMO SANDBOX` badge visible; promo `STUDENT20` applied (`Applied! Discount EGP 750.00. Estimated total: EGP 3000.00`); guest checkout created `PAY-20261230-C4B04018` (`Pending`), provisional member `RLY-2026-91378`.
  - `Simulate Success`: Confirmed `"Demo sandbox payment confirmed (SUCCEEDED). Your subscription is now active."` and `Succeeded` status badge (`0` application console errors, `0` failed network requests across `44/44` requests; 1 unrelated local Chrome-extension CSP `eval` error).
  - `/offers`: `DEMO OFFERS` badge and 10 demo offers rendered.
  - `/portal` (unauthenticated): SSR middleware redirected to `/auth/login?next=%2Fportal`.

---

## 4. Migration 5 Compatibility Audit for Supabase PostgreSQL `17.12`
Static audit of `apps/api/prisma/migrations/20261230000005_phase04_membership_and_payments/migration.sql` (`30,969` bytes):
- `CREATE EXTENSION` / `pgcrypto`: **`false`** (uses core PG 13+ `gen_random_uuid()`).
- PG 18-only syntax (`WITHOUT OVERLAPS`, virtual generated cols, `uuidv7()`): **`false`**.
- `chk_payment_exclusive_arc`: **`true`**.
- `uniq_active_time_subscription_per_member`: **`true`**.
- `uniq_checkin_debit_per_attendance`: **`true`**.
- Append-only trigger functions (`prevent_subscription_history_mutation`, `prevent_visit_ledger_mutation`): both pin `SET search_path = ''` and `SECURITY INVOKER` (verified in `pg_proc`).
- RLS enabled: **`15 / 15` new tables**.
- Policies created: **`41` new policies** (`60` total across `27` tables), **`0` non-`rally_api_role` policies**.

---

## 5. Exit Criteria Checklist

| Exit Criterion | Status | Evidence |
| --- | --- | --- |
| Payment E2E tests passed | **PASSED (Local)** | `payments-integrity.test.ts` 6/6 + live HTTP E2E |
| Subscription lifecycle E2E passed | **PASSED (Local)** | `membership-engine.test.ts` 5/5 (renew, upgrade, downgrade, suspend/reactivate, cancel, expire, race) |
| Frontend ↔ Backend checkout integration passed | **PASSED (Chrome + HTTP/SSR/API)** | Live Chrome E2E on `:3000` + `:4000` + PG 19 passed (`0` app console errors, `0` failed requests) after fixing `X-Checkout-Token` CORS header |
| Member portal displays real subscription data | **PASSED (API + Build)** | Authenticated E2E asserts `/subscriptions/me` & `/payments/me`; `PortalClient.tsx` wired w/ guest claim |
| Migration 5 validated against PG 17 | **SQL Audit PASSED · Remote Run PENDING** | Clean static PG 17.12 compatibility audit; remote `prisma migrate deploy` awaits explicit approval |
| Security and regression tests passed | **PASSED (Local)** | `database-security.test.ts` 6/6 (27 tables / 60 policies), `auth-rbac` 7/7, `api` 8/8, `idempotency` 5/5 |
| Deployment readiness documented | **PASSED** | Runbook below |
| Affected Supabase secrets rotated | **PARTIAL — SECRET KEY ROTATED, LEGACY KEY STILL ACTIVE** | `SUPABASE_SECRET_KEY` verified working against `pgigibkumyxqkcjaanum`; legacy `SUPABASE_SERVICE_ROLE_KEY` in `apps/api/.env` is still active and must be revoked/disabled separately in Supabase Dashboard if desired |

---

## 6. Deployment Readiness Runbook (When Approved)
1. **Rotate** `SUPABASE_SECRET_KEY` / legacy `service_role` in Supabase Dashboard (`pgigibkumyxqkcjaanum`), update ignored local `apps/api/.env`.
2. **Verify preflight** (`DIRECT_URL` = owner `:5432`, `DATABASE_URL` = `rally_api_user` `:6543?pgbouncer=true&sslmode=require`).
3. **Deploy Migration 5** via canonical Prisma CLI: `pnpm --filter @rally/api prisma:migrate:deploy` (`5/5` migrations).
4. **Seed idempotently**: `pnpm --filter @rally/api prisma:seed` twice (verify identical counts; `Pace`/`Stride`/`Sprint` active, 5 access-product templates remain `DRAFT`/`priceEgp=null`).
5. **Verify remotely**: 27 tables `rowsecurity=true`, 60 policies `TO rally_api_role`, 0 grants to `PUBLIC`/`anon`/`authenticated`, PostgREST `anon` HTTP `401`, Security Advisor 0 new warnings, non-destructive `rally_api_user` probes.
6. **Approve draft pricing** only when commercial prices/terms for Weekly Pass, Daily Pass, and Visit Packs are finalized.
