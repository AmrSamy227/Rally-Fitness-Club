# RALLY Fitness Club — Implementation Roadmap

> **Aligned Delivery Sequence:** 11 dependency-aware phases (`Phase 00` → `Phase 10`), matching the approved vertical execution order.  
> **Rule:** Never build CRM/Admin before the core Foundation → DB → Auth/RBAC → Membership/Payments → Member/Reception spine is solid and tested.

```mermaid
flowchart LR
  P0["P00\nPlan & Lock"] --> P1["P01\nFoundation &\nDesign System"]
  P1 --> P2["P02\nBackend &\nDB Base"]
  P2 --> P3["P03\nAuth, Identity\n& Multi-Role RBAC"]
  P3 --> P4["P04\nMembership &\nPayments"]
  P4 --> P5["P05\nMember Portal\n& Reception"]
  P4 --> P6["P06\nTrainers &\nPT Portal"]
  P5 --> P7["P07\nAdmin &\nCRM"]
  P6 --> P7
  P4 --> P8["P08\nStore, Inventory\n& POS"]
  P5 --> P9["P09\nClasses, Notifs\n& Analytics"]
  P7 --> P9
  P8 --> P9
  P9 --> P10["P10\nQA, Security &\nDeployment"]
```

---

## Phase 00 — Discovery, Architecture Review & Decision Lock *(Complete — Pending Final Sign-Off)*
- **Deliverables**: 13 synchronized planning documents inside `docs/planning/` with D1–D5 and Corrections A–E locked.
- **Definition of Done**: User signs off to start Phase 01.

---

## Phase 01 — Foundation, Monorepo, Incremental Next.js Migration & Design System (D1, D2) *(Foundation & Pilot Complete ✅)*
- **Completed in Phase 01**: pnpm monorepo (`apps/web`, reserved `apps/api`, `packages/shared`), strict `tsconfig.base.json`, Tailwind v4 RALLY Design System tokens + 15 reusable UI primitives + `/design-system` showcase (zero fake KPIs), WebP image optimization (`69.63 MB` → `4.58 MB`, -93.4%), shared brand/shell/map/trainer components (`Preloader`, GSAP `PageTransition`, `Grainient`, `TrainerCarousel`, Leaflet dark map with mobile `isolate` z-index fix), and Next.js App Router pilot migrations for **`/`** (full 11-section home) and **`/locations`** (`marketingLocations`, `locationStatus` per D3). All 10 remaining nav routes (`/classes`, `/memberships`, `/offers`, `/nutrition`, `/shop`, `/trainers`, `/facilities`, `/community`, `/reviews`, `/contact`) return HTTP 200 via `MigrationRouteStub` and remain queued for full migration alongside backend wiring. Legacy Vite root app and `vercel.json` remain preserved and green.
- **Dependencies**: Phase 00 sign-off.
- **Security Concerns**: Zero server secrets in `apps/web`.
- **Tests Verified**: `pnpm typecheck`, `pnpm lint`, `pnpm build:web` (16/16 static pages), legacy `vite build`, HTTP 200 across all 13 routes, CDP desktop (`1440×900`) & mobile (`390×844`) visual parity check (`CONSOLE_ERRORS_COUNT=0`, `overflowX=false`).
- **Execution Log**: [PHASE_01_LOG.md](../implementation/PHASE_01_LOG.md)
- **Next**: Phase 02 (Backend & DB Foundation) — pending user go-ahead.

---

## Phase 02 — Backend & Database Foundation (D3, Correction E) *(Closed, Hardened & Committed ✅)*
- **Completed & Verified (Local PG 19 + Remote Supabase PG 17.12 `pgigibkumyxqkcjaanum`)**: Express modular monolith (`apps/api`) with Helmet, strict CORS allowlist, rate limiting, Pino redaction, request IDs, Zod env/request validation, standardized error/not-found envelopes, graceful shutdown, and DB-backed `Idempotency-Key` middleware (`purgeExpiredIdempotencyKeys`). Prisma 6.19.2 schema & **3 versioned migrations** deployed via `prisma migrate deploy` (`8` foundation tables, `audit_logs` append-only trigger w/ `search_path=""`, `rally_api_role` least-privilege `NOBYPASSRLS` role, default-deny RLS for `anon`/`authenticated`, `_prisma_migrations` grants revoked). Idempotent double-seed (`1` demo branch, `5` canonical marketing locations, `10` roles, `34` permissions, `148` role-permission rows, `10` `site_settings` defaults). Restricted `rally_api_user` provisioned on Supabase (`:6543?pgbouncer=true&sslmode=require`). Endpoints `/api/v1/health`, `/api/v1/branches`, `/api/v1/marketing-locations` verified live against remote Supabase. Typed frontend client boundary in `apps/web/src/lib/api/`.
- **Verified**: **19/19 Vitest + Supertest tests** (local PG 19 under simulated non-superuser owner + `rally_api_user`), **live remote Supabase `rally_api_user` privilege probe** (all 9 forbidden DDL/write statements denied `42501`, zero-residue `idempotency_keys` CRUD ok), **live PostgREST `anon` probe** (`HTTP 401`), **Security Advisor `0011` cleared**, **live Express API checks** (`200`/`400`/`404` with `sslmode=require`).
- **Logs**: [PHASE_02_LOG.md](../implementation/PHASE_02_LOG.md) · [PHASE_02_SUPABASE_AUDIT.md](../implementation/PHASE_02_SUPABASE_AUDIT.md)
- **Next**: **Phase 03 — Authentication, Guest Identity & Multi-Role RBAC**.

---

## Phase 03 — Authentication, Guest Checkout Identity & Multi-Role RBAC (Corrections A & B) *(Deployed, Verified & Committed ✅)*
- **Completed & Verified (Local PG 19 + Remote Supabase PG 17.12 `pgigibkumyxqkcjaanum`)**: Supabase Auth SSR helpers + `src/middleware.ts` (`getUser()` protecting `/portal`, `/admin`, `/reception`, `/trainer`), `/auth/{login,register,forgot-password,set-password,callback}` (open-redirect-safe PKCE exchange), minimal `/portal` identity shell calling live `GET /api/v1/auth/me`, `jose` ES256 JWKS JWT verification ignoring `user_metadata` (plus authoritative `supabaseAdmin.auth.admin.getUserById()` `email_confirmed_at` fallback for real GoTrue access tokens), `member_profiles` (`PROVISIONAL | VERIFIED`), `staff_profiles`, M2M `staff_roles`, `staff_permission_overrides` (`DENY` always wins), Correction A `POST /api/v1/identity/provisional` (`409 SIGN_IN_REQUIRED` zero-leak), `POST /api/v1/auth/{onboarding/complete,claim-provisional}`, `GET/PATCH /api/v1/members/me`, `/api/v1/admin/{roles,staff}` anti-escalation + best-effort global `signOut` on offboarding, and hardened `validate.ts` (`ParseableSchema` / `isZodErrorLike`).
- **Verified**: **4/4 migrations** on local PG 19 and remote Supabase PG 17.12 (`12` tables, `19` explicit RLS policies scoped to `rally_api_role`, `0` grants to `PUBLIC`/`anon`/`authenticated`, `11/11` forbidden `rally_api_user` statements denied `42501`, `4/4` PostgREST `anon` `HTTP 401`), **26/26 local Vitest tests**, **live remote ES256 JWKS + Guest → Member Claim + `409` anti-takeover + `user_metadata` spoof `403` + recovery link generation** (synthetic fixtures cleaned up; `member_profiles=0`), plus `api build`, `typecheck`, `lint`, `build:web` (21/21 routes + middleware), and legacy Vite build.
- **Not Yet Manually Tested**: Interactive Google OAuth browser consent (requires provider keys in Supabase Dashboard), real SMTP inbox delivery/click-through, and full Phase 04+ Member Portal journey.
- **Execution Log**: [PHASE_03_LOG.md](../implementation/PHASE_03_LOG.md)
- **Next**: **Phase 04 — Membership Engine & Payment Architecture**.

---

## Phase 04 — Membership Engine & Payment Architecture (D4, D5, Correction D) *(Phase 04.1 Hardened Locally — Remote Migration 5 Pending Approval)*
- **Completed & Verified Locally (PG 19)**: Canonical RALLY catalog preserved (`Pace`, `Stride`, `Sprint`, 9 exact terms, 19 benefits, 57 entitlements, 4 add-ons, 10 demo promotions scoped to `TIME_BASED`) + 5 `DRAFT` unpriced access-product templates (`weekly-pass`, `daily-pass`, `visit-pack-5/10/20`) supporting arbitrary future visit packs. Migration 5 (`15` new tables → **`27` public app tables, `60` RLS policies**), `chk_payment_exclusive_arc`, append-only triggers on `subscription_history` & `visit_ledger`, `plan_snapshot_json` purchase-time snapshots, non-mutating `validateAccessEntitlement`, atomic `deductVisitAtomically` (`SELECT ... FOR UPDATE`), idempotent `runLifecycleSweep`, `PaymentProviderAdapter` (`MockSandboxProvider` `isSimulated=true`, `ManualTransferProvider`, `ReceptionPosProvider`, Paymob/Kashier HMAC stubs), raw-body webhook deduplication (`INSERT ... ON CONFLICT DO NOTHING`), unused-visit refund cap, and live `/memberships`, `/offers`, `/memberships/checkout`, and `/portal` integration.
- **Phase 04.1 Hardening**: Auto-onboarded verified signed-in users missing `MemberProfile` during checkout, normalized `/api/v1` base URL helper, added read-only server polling after mock payment + failed/retry states, added **Claim Guest Membership** action in `/portal`, expanded E2E coverage to **37/37 Vitest tests** (`6/6` suites), completed live HTTP/SSR/API local stack E2E (`:3000` ↔ `:4000` ↔ PG 19), and audited Migration 5 static SQL compatibility for PG `17.12`. *(Interactive Chrome click-through was blocked only by Chrome remote debugging not running.)*
- **Pending Before Phase 05 Go-Live**: Explicit user approval for remote Migration 5 + seed on Supabase **`pgigibkumyxqkcjaanum`** (PG 17.12), Supabase secret-key rotation, commercial pricing for draft access products, optional manual Chrome walkthrough, and PR reviews/merges.
- **Logs**: [PHASE_04_LOG.md](../implementation/PHASE_04_LOG.md) · [PHASE_04_1_HARDENING.md](../implementation/PHASE_04_1_HARDENING.md)

---

## Phase 05 — Member Portal, Digital Card, Reception & Attendance (D4)
- **Scope**: Opaque rotating QR/barcode credentials, `/portal` & `/portal/card`, high-contrast dark `/reception` scanner workspace with live Supabase Realtime feed, atomic `POST /reception/check-in` (**`Idempotency-Key` + open attendance session detection + `UNIQUE(attendance_id)` debit guard + legitimate re-entry after checkout**), `POST /reception/check-out/:attendanceId`, Attendance & Access Logs views.
- **DB Changes**: `access_credentials`, `access_points`, `attendance_records` (partial unique open session index), `access_logs`, `visit_ledger` debit unique index.
- **APIs**: `/cards/me*`, `/admin/members/:id/card/revoke`, `/reception/*`, `/attendance/me`, `/admin/attendance*`, `/admin/access-logs`.
- **Tests**: Concurrent double check-in race test (1 granted / 1 `ALREADY_CHECKED_IN`, 1 debit max), legitimate checkout → re-entry test respecting `same_day_reentry_consumes_visit`, revoked QR denial test.
- **DoD**: Journey 4 passes with `< 300ms` p95 check-in latency.

---

## Phase 06 — Trainers, Personal Training & Trainer Portal (Correction C)
- **Scope**: Trainer profiles, availability, **3-level PT/Trainer model** (`trainer_assignments` `PRIMARY|SECONDARY`, `member_pt_packages.assigned_trainer_id`, `pt_sessions.trainer_id` supporting substitutes), `pt_plans`, `pt_session_ledger`, configurable 12h cancel cutoff (`site_settings`), `/portal/pt`, restricted `/trainer` portal, dynamic public `/trainers`.
- **DB Changes**: `trainer_profiles`, `trainer_availability`, `trainer_assignments`, `pt_plans`, `member_pt_packages`, `pt_sessions`, `pt_session_ledger`.
- **APIs**: `/trainers*`, `/admin/trainers`, `/pt/*`, `/admin/pt/*`, `/trainer/*`.
- **Tests**: Trainer cross-client 403 test, financial field stripping check, substitute session coach test, double session completion idempotency test.
- **DoD**: Journey 3 passes end-to-end.

---

## Phase 07 — Admin Operations Center & Internal CRM
- **Scope**: Grouped 7-domain `/admin` sidebar, live Overview KPIs & queues scoped to **operational `branches`** only (separate screen for `marketing_locations`), Leads pipeline, Member CRM Timeline with visibility scopes (`ALL_STAFF` / `CRM_ADMIN` / `ADMIN_FINANCE`), retention segments, staff multi-role UI, `site_settings` policy editor, immutable `audit_logs` viewer. Wire public Contact / Book Tour / Footer Free Pass forms to `POST /leads/public`.
- **DB Changes**: `leads`, `crm_activities`.
- **APIs**: `/leads/public`, `/admin/crm/*`, `/admin/marketing-locations`, `/admin/branches`, `/admin/audit-logs`, `/admin/settings`.
- **Tests**: Lead normalization & auto-conversion test, note visibility scope test, policy update audit log test.
- **DoD**: Journey 5 & Journey 8 pass using real DB queries.

---

## Phase 08 — Store, Inventory & Unified POS
- **Scope**: Seed 54+ existing shop products into DB + Supabase Storage images, Admin catalog/variants/inventory/order management, wire public `/shop` & `/cart` to backend reservation/checkout, build unified `/reception/pos` sharing the exact same `inventory_items` & `orders` tables (`channel: ONLINE | POS`).
- **DB Changes**: `product_categories`, `products`, `product_variants`, `inventory_items`, `stock_movements`, `carts`, `cart_items`, `orders`, `order_items`.
- **APIs**: `/store/*`, `/cart*`, `/orders/*`, `/admin/store/*`, `/admin/inventory/*`, `/admin/orders/*`, `/pos/sales`.
- **Tests**: Concurrent online checkout + POS sale competing for last unit (exactly one wins, zero negative stock).
- **DoD**: Journey 6 & Journey 7 pass end-to-end.

---

## Phase 09 — Classes, Notifications & Advanced Analytics
- **Scope**: `class_types`, `class_schedules`, dated `class_instances`, `class_bookings` + waitlist auto-promotion, Resend + React Email templates (welcome, invite, payment, expiry warning, order status, PT/class reminder), in-app notifications & consent preferences, segmented reports (Membership, Attendance, Trainers, Store, Financial by `purpose`, CRM), optional PostHog (masked inputs).
- **DB Changes**: `class_types`, `class_schedules`, `class_instances`, `class_bookings`, `notifications`, `email_delivery_logs`, `notification_preferences`.
- **APIs**: `/classes/*`, `/admin/classes*`, `/notifications/me`, `/admin/reports/*`.
- **Tests**: Class capacity race, waitlist promotion, marketing opt-out enforcement, revenue reconciliation test.
- **DoD**: Zero hardcoded charts; reports reconcile exactly to ledger sums.

---

## Phase 10 — QA, Security Hardening, Performance Parity & Deployment
- **Scope**: Complete Playwright E2E suite for all 8 journeys, security/RBAC audit, Chrome DevTools / Lighthouse / LCP / a11y audit, production deployment (Vercel + Render + Supabase + Resend), backup restore drill, runbook documentation.
- **DoD**: CI green (typecheck + lint + unit + integration + E2E + build), zero critical/high findings, all secrets cleanly separated.
