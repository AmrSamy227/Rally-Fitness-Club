# RALLY Fitness Club — Staff Account Onboarding & RBAC Guide

## 1. Security & Identity Model
- Every staff member has a **unique Supabase Auth user**, a linked `StaffProfile`, one or more `StaffRole` records, and an operational `defaultBranchId`.
- Authorization is strictly database-backed (`staff_profiles` + `staff_roles` + `staff_permission_overrides`); `user_metadata` claims are never trusted.
- Passwords are never generated or shared by admins; invited staff confirm their email via `/auth/callback?next=/auth/set-password` and set their own password.
- `SUPABASE_SECRET_KEY` remains strictly server-side (`apps/api` and CLI scripts only).

## 2. One-Time Initial Owner Bootstrap
There is **no public HTTP bootstrap endpoint**. Once the initial owner's real email is ready, provision `OWNER_SUPER_ADMIN` once from the operator terminal:

```powershell
# Without sending email (recommended before SMTP/deployment):
node scripts/operations/bootstrap-owner.mjs --email "<real-owner-email>" --name "<Owner Full Name>"

# Or with invitation email (only after Vercel URL + Custom SMTP are configured):
node scripts/operations/bootstrap-owner.mjs --email "<real-owner-email>" --name "<Owner Full Name>" --send-invite --redirect-url "https://<your-app-url>/auth/callback?next=/auth/set-password"
```

## 3. Server-Side Staff Invitation Workflow (`POST /api/v1/admin/staff/invite`)
- Requires `staff:manage` permission (`OWNER_SUPER_ADMIN` or `ADMIN`).
- **Anti-escalation**: Only `OWNER_SUPER_ADMIN` can invite another `OWNER_SUPER_ADMIN`.
- **Safe Default**: Disabled (`503 INVITATIONS_DISABLED`) unless `STAFF_INVITATIONS_ENABLED=true` and a valid `PUBLIC_APP_URL` (non-`localhost` in production) are configured.
- **Idempotency**: Reuses existing `StaffProfile` or existing Supabase Auth user without creating duplicate Auth accounts, and logs `staff:invited` to `audit_logs`.

## 4. Planned Staff Onboarding Matrix (Recipients Pending Approval)

| Function | Role Key | Branch Assignment | Recipient Email | Invitation Status |
|---|---|---|---|---|
| Initial Owner | `OWNER_SUPER_ADMIN` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Gym Manager | `GYM_MANAGER` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Operations Admin | `ADMIN` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Reception | `RECEPTIONIST` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| CRM Sales | `CRM_SALES` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Trainers (5 coaches) | `TRAINER` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Finance | `FINANCE` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Store Manager | `STORE_MANAGER` | `flagship-new-cairo` | *Pending owner input* | Not sent |
| Store Employees | `STORE_EMPLOYEE` | `flagship-new-cairo` | *Pending owner input* | Not sent |
