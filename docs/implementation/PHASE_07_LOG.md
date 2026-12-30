# RALLY Fitness Club — Phase 07 Implementation Log
**Phase**: `Phase 07 — Admin Operations Center & Internal CRM`
**Branch**: `phase-07/admin-operations-crm` (branched from `72df25c`)
**Status**: Implemented & Verified Locally (PG 19) · Remote Migrations 6–9 Pending Explicit Approval

---

## 1. Initial Audit & Design Research
- **Design Deliverables Created**:
  - [PHASE_07_DESIGN_RESEARCH.md](../design/PHASE_07_DESIGN_RESEARCH.md)
  - [PHASE_07_ART_DIRECTION.md](../design/PHASE_07_ART_DIRECTION.md)
  - [PHASE_07_DESIGN_SYSTEM.md](../design/PHASE_07_DESIGN_SYSTEM.md)
  - [PHASE_07_MOTION_SYSTEM.md](../design/PHASE_07_MOTION_SYSTEM.md)
  - [PHASE_07_UI_REVIEW.md](../design/PHASE_07_UI_REVIEW.md)
  - UI/UX Pro Max persisted baseline: `design-system/rally-admin/MASTER.md`.
- **Reused**: `@rally/shared` permissions (`crm:leads`, `crm:read`, `crm:write`, `members:read`, `members:update`, `staff:manage`, `locations:manage`, `settings:manage`, `audit:read`, `reports:read`), `staff.service.ts`, `memberships.service.ts`, `AuditLog`, `SiteSetting`, and `@/components/ui`.

## 2. Database & Migration 9 (`20261231000009_phase07_crm_leads_activities`)
- Added `leads` & `crm_activities` tables + enums (`lead_status`, `lead_priority`, `lead_source`, `crm_activity_type`, `note_visibility`) → **41** total public app tables, **100** RLS policies scoped `TO rally_api_role`.
- Added `UPDATE` grants & `rally_api_role` RLS policies for `site_settings` and `branches` (strictly preserving `marketing_locations` separation).

## 3. API Endpoints Implemented (`/api/v1`)
- **Public**: `POST /leads/public` (rate-limited).
- **Overview & Reports (`reports:read`)**: `GET /admin/overview`, `GET /admin/overview/trends`, `GET /admin/reports/overview` (`Africa/Cairo` timezone, pending payments excluded from revenue, refunds subtracted).
- **CRM (`crm:read`, `crm:leads`, `crm:write`)**: `GET/POST /admin/crm/leads`, `GET/PATCH /admin/crm/leads/:id`, `POST /admin/crm/leads/:id/assign`, `POST /admin/crm/leads/:id/activities`, `POST /admin/crm/leads/:id/convert` (atomic & idempotent), `GET /admin/crm/activities`, `GET /admin/crm/follow-ups`, `GET /admin/crm/timeline/:entityType/:entityId` (visibility-scoped).
- **Members (`members:read`, `members:update`)**: `GET /admin/members`, `GET /admin/members/:id`, `GET /admin/members/:id/timeline`, `PATCH /admin/members/:id`.
- **Branches (`locations:manage`)**: `GET/PATCH /admin/branches`.
- **Settings (`settings:manage`)**: `GET /admin/settings`, `PATCH /admin/settings/:key` (allowlisted keys only; before/after audited).
- **Audit (`audit:read`)**: `GET /admin/audit-logs` (read-only, sensitive metadata redacted).

## 4. Frontend (`/admin` Workspace — RALLY Club Pulse)
- Protected `/admin` layout (`AdminLayout` + `middleware.ts`) + permission-aware 7-domain `AdminShell` + accessible `TrendChart` + GSAP staggered reveal.
- Pages implemented: `/admin`, `/admin/crm/leads`, `/admin/crm/leads/[id]`, `/admin/members`, `/admin/members/[id]`, `/admin/memberships`, `/admin/staff`, `/admin/branches`, `/admin/settings`, `/admin/audit`, `/admin/reports`.
- Lead Assignment dropdown added to `/admin/crm/leads/[id]`; `design-system/rally-admin/{MASTER.md,tokens.css,tokens.json}` reconciled to RALLY's canonical identity (`#FF6A2A` / `#171717` / `#FFFFFF` / `#F6F6F5` / `Archivo`).
- Existing UI preserved: only `PortalClient.tsx` received a permission-gated `Admin Center` link.

## 5. Verification & Remote Status
- `pnpm db:migrate:verify` (PG 19): **9/9 Vitest suites (49/49 tests)**, `typecheck`, `lint`, `build:api`, and `build:web` (`22/22` static + SSR routes) passed.
- **Authenticated Chrome Browser Acceptance**: Passed across all 9 `/admin` sidebar routes, CRM lifecycle (create -> assign -> activity/follow-up -> status -> convert + duplicate protection), Member 360°, `/admin/memberships`, `/admin/settings` + `/admin/audit` (`SITE_SETTING_UPDATED`), `/admin/branches`, responsive viewports (`1440px`, `1024px`, `768px`, `375px` mobile drawer, zero horizontal overflow), GSAP + `prefers-reduced-motion: reduce`, with 0 app console errors and 0 failed network requests. Synthetic test data and ephemeral staff account were cleaned up afterward.
- **Remote Supabase (`pgigibkumyxqkcjaanum`, PostgreSQL `17.12`)**:
  - Pre-migration backup taken outside repo (`pg_dump --schema=public`, `132,583` bytes).
  - **Migrations 1–9 applied & verified** via `pnpm db:migrate:remote`: `41` public tables, RLS enabled on `41/41` tables, `98` policies scoped strictly `TO rally_api_role`, `5` append-only ledger/audit triggers, `ON DELETE RESTRICT` on `pt_session_ledger.actor_staff_id`, anonymous PostgREST returns `401`.
  - Idempotent remote seed verified (`branches: 1`, `marketing_locations: 5`, `roles: 10`, `permissions: 34`, `access_points: 2`, `trainers: 5`, `pt_plans: 4` all `DRAFT`, `staff_profiles: 0`).
  - Added server-side `POST /api/v1/admin/staff/invite` (`STAFF_INVITATIONS_ENABLED=false` safe default) and CLI `scripts/operations/bootstrap-owner.mjs`.
  - Operational docs created: `docs/operations/PRODUCTION_SUPABASE_SETUP.md` and `docs/operations/STAFF_ACCOUNT_ONBOARDING.md`.
  - Email invitations remain disabled and no Vercel/Render deployment was performed.
