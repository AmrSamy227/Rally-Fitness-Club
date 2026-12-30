# RALLY Fitness Club — Production Supabase Setup & Remote Verification

**Project Reference**: `pgigibkumyxqkcjaanum` (`eu-west-1`)  
**Database Engine**: PostgreSQL `17.12`  
**Branch**: `phase-07/admin-operations-crm`  
**Status**: Migrations `1–9` applied & verified remotely · Email invitations disabled pending deployment & custom SMTP · No Vercel/Render deployment performed

---

## 1. Remote Database State (Verified)
- **Applied Migrations (`9/9`)**:
  1. `20261230000001_phase02_foundation_tables`
  2. `20261230000002_phase02_roles_and_rls`
  3. `20261230000003_phase02_security_hardening`
  4. `20261230000004_phase03_identity_and_rbac`
  5. `20261230000005_phase04_membership_and_payments`
  6. `20261231000006_phase05_cards_attendance_reception`
  7. `20261231000007_phase06_trainers_and_pt`
  8. `20261231000008_phase06_pt_ledger_restrict_fk`
  9. `20261231000009_phase07_crm_leads_activities`
- **Schema & RLS**:
  - `41` public application tables; RLS enabled on all `41` tables (`0` unprotected).
  - `98` explicit RLS policies scoped strictly `TO rally_api_role`.
  - Append-only triggers active on `audit_logs`, `subscription_history`, `visit_ledger`, `access_logs`, and `pt_session_ledger`.
  - `pt_session_ledger.actor_staff_id` uses `ON DELETE RESTRICT` (`confdeltype = 'r'`).
  - Anonymous PostgREST (`SUPABASE_PUBLISHABLE_KEY`) returns `401` on protected tables (`leads`, `staff_profiles`, `member_profiles`, `payment_transactions`, `audit_logs`).
- **Pre-Migration Backup**:
  - Taken outside repository before deploying Migrations 6–9 (`pg_dump --schema=public`, `132,583` bytes).
- **Idempotent Seed State**:
  - `branches`: `1` (`flagship-new-cairo`)
  - `marketing_locations`: `5`
  - `roles`: `10`, `permissions`: `34`, `role_permissions`: `148`
  - `access_points`: `2`, `trainers`: `5`, `trainer_availability`: `25`, `pt_plans`: `4` (all `DRAFT`, `is_active = false`)
  - `benefits`: `19`, `membership_plans`: `8`, `addons`: `4`, `promotions`: `10`, `site_settings`: `10`
  - `staff_profiles`: `0` (no invented or placeholder staff accounts created)

## 2. Custom Domain, SMTP (Resend) & Redirect URL Checklist
RALLY does not currently own a custom domain; configuration remains domain-independent. Before enabling live staff invitations (`STAFF_INVITATIONS_ENABLED=true`):

1. **Deploy Web & API** (Vercel + Render) to obtain the live frontend URL (e.g., `https://<project>.vercel.app` initially, then your custom domain later).
2. **Supabase Auth → URL Configuration**:
   - **Site URL**: Set to the deployed frontend URL (never `localhost` in production).
   - **Redirect URLs**: Add `<PUBLIC_APP_URL>/auth/callback` and `<PUBLIC_APP_URL>/auth/callback?next=/auth/set-password`.
   - Callback handler in codebase: `apps/web/src/app/auth/callback/route.ts` → exchanges `code` for session and redirects to `/auth/set-password`.
3. **Custom SMTP (Recommended: Resend)**:
   - Supabase's built-in email service is for testing only (team members only, ~2 emails/hour).
   - Verify your sending domain in Resend (DNS SPF/DKIM/DMARC records) and configure sender `RALLY Fitness Club <no-reply@your-domain.com>` in **Supabase Dashboard → Authentication → SMTP Settings**.
4. **Email Templates (RALLY Branding)**:
   - Customize **Invite user**, **Confirm signup**, and **Reset password** templates in Supabase Auth with RALLY branding (`#FF6A2A` / `#171717`).
5. **API Environment Flags**:
   - Set `PUBLIC_APP_URL=<deployed-frontend-url>` and `STAFF_INVITATIONS_ENABLED=true` in the API server environment only after Steps 1–4 are complete.
