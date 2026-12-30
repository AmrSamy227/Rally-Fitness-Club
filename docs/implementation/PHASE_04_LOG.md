# Phase 04 Implementation Log — Expanded Membership Catalog & Payment Architecture

- **Branch**: `phase-04/membership-payment` (branched cleanly from repaired Phase 03 checkpoint `9040387`)
- **Status**: **Local Verified (PostgreSQL 19) — Remote Supabase Migration 5 Pending Explicit Approval**
- **Remote Supabase (`pgigibkumyxqkcjaanum`, PG 17.12)**: **UNTOUCHED** — Migration 5 has NOT been deployed remotely.

---

## 1. Canonical Catalog Preservation & Access-Product Expansion

### Preserved Canonical RALLY Catalog (Untouched)
- **`Pace`** (`pace`, *"Train on your own terms."*) — `1m: EGP 900.00`, `3m: EGP 2,400.00`, `12m: EGP 7,800.00`
- **`Stride`** (`stride`, `isFeatured: true`, *"The gym floor and every class."*) — `1m: EGP 1,400.00`, `3m: EGP 3,750.00`, `12m: EGP 12,600.00`
- **`Sprint`** (`sprint`, *"A trainer beside you each week."*) — `1m: EGP 2,400.00`, `3m: EGP 6,600.00`, `12m: EGP 22,800.00`
- All **4 benefit groups**, **19 benefits**, and **57 plan entitlements** preserved from `src/shared/data/benefits.ts`.
- All **4 add-ons** (`sauna: 150.00`, `inbody: 200.00`, `guest: 120.00`, `locker: 180.00` EGP) preserved in `addon_catalog`.
- All **10 existing demo promotions** (`RALLY3PLUS1`, `RALLYSTART`, `STUDENT20`, `RALLYDUO`, `SQUAD25`, `ANNUALPRO`, `SUMMER8W`, `BRING1`, `BLACKRALLY`, `KITUP`) preserved with `isDemo: true` and scoped strictly to `applicablePlanTypes = ['TIME_BASED']` so they never silently apply to new access products.

### New Flexible Access Product Templates (`DRAFT` / Inactive / Unpriced — Pending Commercial Approval)
| Code | Type | Default Term | Status | Price | Auto-Renew |
| --- | --- | --- | --- | --- | --- |
| `weekly-pass` | `WEEKLY_PASS` | 7 days | `DRAFT` (`isActive=false`, `isPublic=false`) | `null` | Forced `false` |
| `daily-pass` | `DAILY_PASS` | 1 day (`BUSINESS_DAY` / `ROLLING_24H`) | `DRAFT` (`isActive=false`, `isPublic=false`) | `null` | Forced `false` |
| `visit-pack-5` | `VISIT_BASED` | 5 visits (60-day expiry template) | `DRAFT` (`isActive=false`, `isPublic=false`) | `null` | `false` |
| `visit-pack-10` | `VISIT_BASED` | 10 visits (90-day expiry template) | `DRAFT` (`isActive=false`, `isPublic=false`) | `null` | `false` |
| `visit-pack-20` | `VISIT_BASED` | 20 visits (180-day expiry template) | `DRAFT` (`isActive=false`, `isPublic=false`) | `null` | `false` |

Any additional visit quantity or duration can be created via `POST /api/v1/admin/membership-plans/:planId/terms` with zero schema changes. Activating any plan/term without a non-null `priceEgp >= 0` is blocked by the API.

---

## 2. Database Schema & Migration 5 (Local PG 19 Only)
- Migration: `apps/api/prisma/migrations/20261230000005_phase04_membership_and_payments/migration.sql`
- **15 new tables** → **27 total public app tables**, **60 explicit RLS policies** scoped strictly `TO rally_api_role`.
- `chk_payment_exclusive_arc` guarantees every `payment_transactions` row links to exactly one target FK matching `purpose` (zero polymorphic UUIDs, zero circular FKs).
- `uniq_active_time_subscription_per_member` prevents duplicate `ACTIVE` `TIME_BASED` subscriptions.
- `uniq_checkin_debit_per_attendance` and `idempotency_key` prevent duplicate visit debits.
- Append-only triggers (`SET search_path = ''`) on `audit_logs`, `subscription_history`, and `visit_ledger`.
- Zero `DELETE` grants for `rally_api_role` on `member_profiles`, `staff_profiles`, `subscriptions`, `member_addons`, `subscription_history`, `visit_balances`, `visit_ledger`, `payment_transactions`, `payment_attempts`, `webhook_events`, `refunds`, `audit_logs`, `branches`.
- `PUBLIC`, `anon`, and `authenticated` retain zero table grants and 0-row RLS fallback.

---

## 3. Exact Local Verification Results

- **Database**: Local PostgreSQL 19 (`127.0.0.1:55432`, `rally_audit_clean`), stopped cleanly after runs.
- **Migrations**: `5/5` applied cleanly.
- **Double Seed Idempotency**:
  `{"branches":1,"marketingLocations":5,"roles":10,"permissions":34,"rolePermissions":148,"siteSettings":10,"benefits":19,"membershipPlans":8,"membershipPlanTerms":14,"planEntitlements":57,"addons":4,"promotions":10}`
- **Vitest (`apps/api`, running as `rally_api_user`)**: **6/6 files, 36/36 passed**:
  - `tests/membership-engine.test.ts`: **5/5 passed**
  - `tests/payments-integrity.test.ts`: **5/5 passed**
  - `tests/database-security.test.ts`: **6/6 passed** (27 tables / 60 policies / 3 append-only triggers / no-DELETE checks)
  - `tests/auth-rbac.test.ts`: **7/7 passed**
  - `tests/api.test.ts`: **8/8 passed**
  - `tests/idempotency.test.ts`: **5/5 passed**
- **Builds & Static Checks (all Exit 0)**:
  - `pnpm --filter @rally/api build` (`tsup`): **60ms**
  - `pnpm typecheck` (`shared`, `web`, `api`): **Exit 0**
  - `pnpm lint` (`shared`, `web`, `api`): **Exit 0**
  - `pnpm build:web` (Next.js 15.5.31): **22/22 routes + Middleware compiled**
  - Legacy Vite build (`npm run build`): **1.20s**

---

## 4. Granular Commits on `phase-04/membership-payment`
1. `587b828` — `docs(phase-04): document expanded membership catalog and payment rules`
2. `e12514a` — `feat(phase-04): add membership catalog, access products, and payment schema`
3. `1785283` — `feat(phase-04): implement catalog, access engine, and subscription lifecycle`
4. `76d475c` — `feat(phase-04): add payment provider abstraction, webhooks, and refunds`
5. `bb380cd` — `test(phase-04): add membership, access, payment, and RLS integration tests`
6. `283faa2` — `feat(phase-04): connect memberships, offers, checkout, and portal UI`
7. *(this commit)* — `docs(phase-04): record local verification log and sync roadmap`

---

## 5. Pending Explicit Approvals Before Next Step
1. **Remote Migration 5**: Explicit approval to run `prisma migrate deploy` + idempotent catalog seed on Supabase **`pgigibkumyxqkcjaanum`** (PG 17.12).
2. **Commercial Pricing**: Approval of prices, expiry windows, class eligibility, and branch restrictions for `weekly-pass`, `daily-pass`, and `visit-pack-5/10/20` before switching them from `DRAFT` to `ACTIVE`.
3. **Pull Requests / Merges**: Review & merge decisions for `phase-01`, `phase-02`, `phase-03`, and `phase-04` (never merged automatically).
4. **Key Rotation**: Rotate `SUPABASE_SECRET_KEY` and legacy `SUPABASE_SERVICE_ROLE_KEY` in Supabase Dashboard because they previously resided in unpushed local Git commits before history remediation.
