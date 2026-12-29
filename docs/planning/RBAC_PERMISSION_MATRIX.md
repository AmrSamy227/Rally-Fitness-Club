# RALLY Fitness Club — RBAC & Permission Matrix

> **Locked Correction B:** Staff members support **multiple roles** via the many-to-many **`staff_roles`** table (replacing a single `staff_profiles.role_id` column), combined with per-staff `ALLOW`/`DENY` permission overrides.  
> **Enforcement Rule:** Always enforced **server-side** in Express middleware (`requireAuth` → `requirePermission` → `requireScope`). Hiding UI buttons is strictly a UX convenience.

---

## 1. Platform Roles (10 Roles)

| Role Key | Audience | Primary Workspace |
| :--- | :--- | :--- |
| `OWNER_SUPER_ADMIN` | Club Owner / Founder | All workspaces + billing, staff, roles, audit, overrides |
| `GYM_MANAGER` | General Gym Manager | Admin Operations, Members, Trainers, Attendance, CRM, Reports |
| `ADMIN` | Operations Administrator | Members, Plans, Subscriptions, Classes, Store, Staff (non-owner) |
| `RECEPTIONIST` | Front-Desk Staff | Reception Scanner, Check-in/out, Walk-in lookup, Basic Leads |
| `CRM_SALES` | Sales & Member Relations | Leads, CRM Activities, Follow-ups, Retention Segments |
| `TRAINER` | Personal Trainer / Coach | Trainer Portal (assigned members / packages / sessions only) |
| `STORE_MANAGER` | Retail Manager | Store Catalog, Variants, Inventory, Orders, POS, Store Reports |
| `STORE_EMPLOYEE` | Retail Associate | POS Sales, Order Fulfillment, Read-only Stock Lookup |
| `FINANCE` | Accounting / Finance Staff | Payments, Manual Transfer Verification, Refunds, Financial Reports |
| `MEMBER` | Gym Member | Member Portal (`me` scope only) |

> **Example Multi-Role Staff:** A front-desk employee who also runs the juice/merch register is assigned both `RECEPTIONIST` + `STORE_EMPLOYEE` in `staff_roles`.

---

## 2. Deterministic Permission Conflict Resolution (Correction B)

When resolving effective permissions for a staff member on **every request**:

1. **Role Union**: Start with the union of all `permissions` granted across **every active role** linked in `staff_roles`.
2. **Explicit `ALLOW` Overrides**: Add any permission present in `staff_permission_overrides` with `effect = 'ALLOW'`.
3. **Explicit `DENY` Overrides (`DENY` ALWAYS WINS)**: Remove any permission present in `staff_permission_overrides` with `effect = 'DENY'`, **even if one or more assigned roles grant it**.
4. **Endpoint Scope Check**:
   - Permissions determine **if** an endpoint may be called; **scope guards** determine **which rows/fields** are returned.
   - Example: A staff member holding **`TRAINER` + `RECEPTIONIST`** can check in any member on `/reception/check-in`, yet on `/trainer/*` and `/pt/sessions/:id/complete` they are still restricted to members/packages/sessions assigned to them (unless they also hold `pt:manage`).
   - Field projection: `GET /members/:id` returns the **union of permitted field groups** across the caller's roles (so a `TRAINER`-only caller never sees payment/CRM data).
   - CRM note visibility resolves to the **highest allowed visibility tier** among the caller's active roles (unless explicitly denied).

---

## 3. Role-vs-Permission Matrix

Legend: **F** = Full · **W** = Read + Operational Write · **R** = Read Only · **O** = Own / Assigned Scope Only · **—** = Denied

| Domain / Capability | Owner | Gym Mgr | Admin | Recep. | CRM | Trainer | Store Mgr | Store Emp | Finance | Member |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Members (`members:*`)** | F | F | F | R/W¹ | R | O² | — | R³ | R | O |
| **Plans & Benefits (`plans:*`)** | F | F | F | R | R | R | — | — | R | R⁴ |
| **Subscriptions (`subscriptions:*`)** | F | F | F | R | R | — | — | — | R | O |
| **Sub Overrides & Visit Adjust (`subscriptions:override`)** | F | W | W | — | — | — | — | — | — | — |
| **Digital Card Revoke (`cards:manage`)** | F | F | F | W | — | — | — | — | — | O⁵ |
| **Reception Check-In (`reception:checkin`)** | F | F | F | F | — | — | — | — | — | — |
| **Attendance Records (`attendance:*`)** | F | F | F | R | R | — | — | — | — | O |
| **Attendance Corrections (`attendance:correct`)** | F | W | W | — | — | — | — | — | — | — |
| **Access Logs / Denials (`access_logs:read`)** | F | R | R | R | — | — | — | — | — | — |
| **Trainers & Marketing Locations (`trainers:manage`, `locations:manage`)** | F | F | F | R | R | O⁶ | — | — | — | R⁴ |
| **PT Assignments (`pt:assign`)** | F | F | F | — | — | — | — | — | — | — |
| **PT Packages & Sessions (`pt:*`)** | F | F | F | R | R | O⁷ | — | — | R⁸ | O |
| **Classes & Bookings (`classes:*`)** | F | F | F | R | R | O⁹ | — | — | — | O |
| **CRM Leads (`crm:leads`)** | F | F | F | W¹⁰ | F | — | — | — | — | — |
| **CRM Member Timeline (`crm:read/write`)** | F | F | F | R¹¹ | F | — | — | — | — | — |
| **Store Products & Categories (`store:manage`)** | F | R | F | R | R | — | F | R | R | R⁴ |
| **Inventory View (`inventory:read`)** | F | R | R | R | — | — | F | R | R | — |
| **Inventory Adjust (`inventory:adjust`)** | F | W | W | — | — | — | F | — | — | — |
| **Orders View & Fulfill (`orders:*`)** | F | R | F | W¹² | R | — | F | W¹² | R | O |
| **POS Sales (`pos:sell`)** | F | W | W | W | — | — | F | W | R | — |
| **Promotions (`promotions:manage`)** | F | F | F | R | R | — | W¹³ | — | R | R⁴ |
| **Payments View (`payments:read`)** | F | R | R | R¹⁴ | — | — | R¹⁵ | — | F | O |
| **Manual Payment Verify (`payments:verify`)** | F | W | W | — | — | — | — | — | F | — |
| **Refunds (`payments:refund`)** | F | W | — | — | — | — | — | — | F | — |
| **Reports — Membership / Attendance** | F | R | R | — | R | — | — | — | R | — |
| **Reports — Financial** | F | R | R | — | — | — | — | — | F | — |
| **Reports — Store / Inventory** | F | R | R | — | — | — | F | — | R | — |
| **Reports — Trainer Utilization** | F | R | R | — | — | O | — | — | — | — |
| **Staff & Roles (`staff:manage`)** | F | — | W¹⁶ | — | — | — | — | — | — | — |
| **System Settings (`settings:manage`)** | F | — | W | — | — | — | — | — | — | — |
| **Audit Logs (`audit:read`)** | F | R | R | — | — | — | — | — | R | — |

### Scope Footnotes
1. Receptionist creates walk-in members and edits basic contact/photo fields only.
2. Trainer sees **only members linked via active `trainer_assignments`, `member_pt_packages.assigned_trainer_id`, or upcoming `pt_sessions.trainer_id`**, with **zero financial, order, or private CRM fields**.
3. Store Employee sees basic name/member number only to attach POS sales.
4. Public active catalog view only.
5. Member may rotate **their own** QR credential.
6. Trainer edits **their own** availability and bio draft.
7. Trainer completes/cancels/adds notes only for **sessions assigned to them** (`pt_sessions.trainer_id`).
8. Finance views PT payment records only, not private coaching notes.
9. Trainer manages roster & attendance for **classes they lead**.
10. Receptionist creates walk-in/phone leads.
11. Receptionist sees `ALL_STAFF` visibility CRM notes only.
12. Can advance fulfillment/pickup status; cannot refund.
13. Store Manager manages `STORE`-scoped promotions only.
14. Receptionist sees status flag (`PAID` / `PENDING`) and shift cash transactions only.
15. Store Manager sees `STORE_ORDER` and `POS_SALE` payments only.
16. Admin cannot grant/revoke `OWNER_SUPER_ADMIN`, edit Owner accounts, or modify their own `DENY` overrides.

---

## 4. CRM Note Visibility Scopes

| Visibility Level | Visible To |
| :--- | :--- |
| `ALL_STAFF` | Owner, Gym Manager, Admin, CRM/Sales, Receptionist |
| `CRM_ADMIN` | Owner, Gym Manager, Admin, CRM/Sales |
| `ADMIN_FINANCE` | Owner, Gym Manager, Admin, Finance |

*(Trainers and Store staff never receive internal CRM notes.)*

---

## 5. Server-Side Resolution Helper (Express Middleware)

```ts
export function resolveEffectivePermissions(
  rolePermissionSets: string[][],
  overrides: Array<{ permissionKey: string; effect: 'ALLOW' | 'DENY' }>,
): Set<string> {
  const effective = new Set<string>()
  for (const perms of rolePermissionSets) {
    for (const key of perms) effective.add(key)
  }
  for (const o of overrides) {
    if (o.effect === 'ALLOW') effective.add(o.permissionKey)
  }
  // DENY always wins over any role or ALLOW override
  for (const o of overrides) {
    if (o.effect === 'DENY') effective.delete(o.permissionKey)
  }
  return effective
}
```
