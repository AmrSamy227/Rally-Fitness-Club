# RALLY Fitness Club — Phase 06 Implementation Log
**Phase**: `Phase 06 — Trainers & Personal Training Management`
**Branch**: `phase-06/trainers-personal-training` (branched from `e28c1a3`)
**Status**: Implemented & Verified Locally (PG 19) · Remote Migration 6 & Migration 7 Pending Explicit Approval

---

## 1. Initial Audit Findings
- **Existing**: `trainers:manage`, `pt:assign`, `pt:manage` permissions in `seed.ts`; `pt_cancel_cutoff_hours: 12` in `site_settings`; `payment_transactions.pt_package_id` column + `chk_payment_exclusive_arc`; `/trainers` public route stub; `/trainer` SSR auth protection in `apps/web/src/middleware.ts`; 5 canonical coach identities in `src/shared/data/trainers.ts`.
- **Missing**: Trainer profiles, availability, exceptions, 3-level PT/Trainer models (`trainer_assignments`, `pt_plans`, `member_pt_packages`, `pt_sessions`, `pt_session_ledger`), PT booking & session engine, trainer portal UI, and live `/trainers` directory integration.

## 2. Database & Migration 7 (`20261231000007_phase06_trainers_and_pt`)
- Added **8 tables**: `trainer_profiles`, `trainer_availability`, `trainer_availability_exceptions`, `trainer_assignments`, `pt_plans`, `member_pt_packages`, `pt_sessions`, `pt_session_ledger` (**39** total app tables, **92** RLS policies scoped `TO rally_api_role`).
- Completed FK `payment_transactions.pt_package_id -> member_pt_packages(id) ON DELETE RESTRICT`.
- Added partial unique index `uniq_active_primary_trainer_per_member` on `trainer_assignments(member_id) WHERE is_active = true AND assignment_type = 'PRIMARY'`.
- Added `CHECK (sessions_remaining >= 0 AND sessions_used >= 0)` on `member_pt_packages` and `CHECK (scheduled_end > scheduled_start)` on `pt_sessions`.
- Added append-only trigger `prevent_pt_ledger_mutation()` (`SET search_path = ''`, `SECURITY INVOKER`) on `pt_session_ledger` + partial unique debit guard `uniq_pt_ledger_session_debit`.
- Seeded 5 canonical RALLY coaches (`salma`, `karim`, `omar`, `nour`, `youssef`) with default weekly availability + 4 `DRAFT` unpriced PT package templates (`pt-single`, `pt-pack-5`, `pt-pack-10`, `pt-pack-20`).

## 3. API Endpoints Implemented (`/api/v1`)
- **Public**: `GET /trainers`, `GET /trainers/:id`, `GET /trainers/:id/availability`, `GET /trainers/:trainerId/available-slots`, `GET /personal-training/packages`.
- **Member (`MEMBER`)**: `GET /members/me/trainer-assignment`, `GET /personal-training/packages/me`, `POST /personal-training/bookings` (`Idempotency-Key` + rate limiter), `GET /personal-training/bookings/me`, `GET /personal-training/bookings/:id`, `POST /personal-training/bookings/:id/cancel` (12h cutoff policy), `POST /personal-training/bookings/:id/reschedule`.
- **Trainer Portal (`pt:manage`)**: `GET /trainer/me/schedule`, `GET /trainer/me/bookings`, `GET /trainer/me/members` (financial fields stripped), `POST /trainer/me/sessions/:id/complete`, `POST /trainer/me/sessions/:id/no-show`.
- **Reception (`reception:checkin`)**: `GET /reception/personal-training/bookings`, `POST /reception/personal-training/bookings/:id/check-in`.
- **Admin (`trainers:manage`, `pt:manage`, `pt:assign`)**: `GET/POST /admin/trainers`, `PATCH /admin/trainers/:id`, `PATCH /admin/trainers/:id/status`, `PUT /admin/trainers/:id/availability`, `POST /admin/trainers/:id/availability-exceptions`, `GET/POST /admin/personal-training/packages`, `PATCH /admin/personal-training/packages/:id`, `POST /admin/personal-training/member-packages`, `POST /admin/members/:memberId/trainer-assignment`, `GET /admin/members/:memberId/trainer-history`, `GET /admin/personal-training/analytics`.

## 4. Frontend Integration (Zero Redesign)
- [trainers/page.tsx](../../apps/web/src/app/(public)/trainers/page.tsx) & [TrainersClient.tsx](../../apps/web/src/app/(public)/trainers/TrainersClient.tsx): Replaced stub using existing `Section` + `TrainerCarousel` + live `/api/v1/trainers` roster section.
- [trainer/page.tsx](../../apps/web/src/app/trainer/page.tsx) & [TrainerClient.tsx](../../apps/web/src/app/trainer/TrainerClient.tsx): Restricted trainer portal matching existing `/portal` & `/reception` card layout.
- [PortalClient.tsx](../../apps/web/src/app/portal/PortalClient.tsx): Added `Personal Training & Sessions` card + `Trainer Portal` link.
- [ReceptionClient.tsx](../../apps/web/src/app/reception/ReceptionClient.tsx): Added `PT Bookings (Branch)` card with `Check In PT` action.

## 5. Verification & Remote Status
- `pnpm db:migrate:local` & `pnpm db:migrate:verify` (PG 19): **8/8 Vitest suites (46/46 tests)**, `typecheck`, `lint`, `build:api`, and `build:web` (`24/24` routes + Middleware) all passed.
- **Remote Supabase (`pgigibkumyxqkcjaanum`)**: Migrations 1–5 applied; **Migrations 6, 7 & 8 NOT applied remotely** pending explicit approval.

## 6. Final Concurrency & Ledger Hardening (Pre-Phase 07 Audit)
- **Corrective Migration 8 (`20261231000008_phase06_pt_ledger_restrict_fk`)**: Changed `pt_session_ledger.actor_staff_id` FK from `ON DELETE SET NULL` to `ON DELETE RESTRICT` in [schema.prisma](../../apps/api/prisma/schema.prisma) and Migration 8 so deleting a referenced `StaffProfile` cannot attempt an implicit `UPDATE` against the append-only `prevent_pt_ledger_mutation()` trigger (verified by automated test).
- **Consistent Member-Level Concurrency Lock**: Updated `createPtBooking` and `reschedulePtBooking` in [pt.service.ts](../../apps/api/src/modules/pt/pt.service.ts) to acquire `SELECT ... FOR UPDATE` in deterministic order (`member_profiles` → `trainer_profiles` → `member_pt_packages`), preventing concurrent same-member double-booking across different trainers and different packages.
- **Trainer Account Linking (`staffId`)**: Updated `updateTrainerProfile` in [trainers.service.ts](../../apps/api/src/modules/trainers/trainers.service.ts) to support admin linking/unlinking of `staffId` (rejecting offboarded or conflicting staff, preserving all trainer/session history, and returning `403` when unlinked).
- **Concurrency & Hardening Tests Added** (`trainers-pt.test.ts`, 5/5 tests):
  1. Same member, two different trainers, two different packages, overlapping time → `[201, 409]` (1 booking created).
  2. Same trainer, two different members, overlapping time → `[201, 409]`.
  3. Concurrent duplicate requests with identical `Idempotency-Key` → both `201` returning same booking ID.
  4. Concurrent bookings competing for the final remaining PT session → `[201, 409]` (1 booking created).
  5. Admin `staffId` unlink/re-link + `ON DELETE RESTRICT` enforcement on `pt_session_ledger.actor_staff_id`.
