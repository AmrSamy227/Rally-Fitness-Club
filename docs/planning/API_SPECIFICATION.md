# RALLY Fitness Club — REST API Specification

> **Base URL:** `/api/v1` · **Format:** JSON · **Auth:** `Authorization: Bearer <supabase_access_token>`  
> **Idempotency:** `Idempotency-Key: <uuid>` **required** on check-in, checkout, manual payment verification, and POS sales.

---

## 1. Standard Response & Error Envelopes
```json
{ "data": {}, "meta": { "page": 1, "limit": 20, "total": 148, "requestId": "req_01J..." } }
```
```json
{ "error": { "code": "NO_REMAINING_VISITS", "message": "Member has 0 visits remaining.", "details": {}, "requestId": "req_01J..." } }
```

---

## 2. Endpoint Catalog by Domain

### 2.1 Health, Operational Branches & Public Marketing Locations (D3)
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service + DB readiness check | Public |
| `GET` | `/marketing-locations` | Public showcase & proposed future sites for `/locations` map | Public |
| `GET/POST/PATCH` | `/admin/marketing-locations` | Manage public marketing locations & optional link to operational branch | `locations:manage` |
| `GET` | `/branches` | List **actual operational branches only** (never proposed locations) | Authenticated / Checkout |
| `GET/POST/PATCH` | `/admin/branches` | Manage operational branches | `settings:manage` |
| `GET` | `/promotions/active` | Active public offers | Public |
| `POST` | `/promotions/validate` | Server-side promo code preview | Public (rate limited) |

### 2.2 Auth & Identity (Correction A)
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/me` | Resolve `auth_user` → linked `MemberProfile` / `StaffProfile` / `staff_roles` / effective permissions / `TrainerProfile` | Authenticated |
| `POST` | `/auth/onboarding/complete` | Finalize `VERIFIED` status after email verification / invite password setup | Authenticated |
| `POST` | `/auth/claim-provisional` | Safely link verified authenticated email to unlinked `PROVISIONAL` member record | Authenticated (`email_verified = true`) |

### 2.3 Members
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET/PATCH` | `/members/me` | Member dashboard summary & self-editable profile fields | `MEMBER` |
| `GET` | `/members` | Search/filter members (status, operational branch, training mode, expiry) | `members:read` |
| `POST` | `/members` | Create member manually at front desk / admin | `members:create` |
| `GET` | `/members/:id` | Role-scoped detail (strips financial/CRM fields for `TRAINER`-only callers) | `members:read` or assigned `TRAINER` |
| `PATCH` | `/members/:id` | Update permitted member record (audited) | `members:update` |

### 2.4 Expanded Membership Catalog, Access Products & Subscriptions (D4)
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/membership-plans` | Public active plans + terms + entitlements (Pace/Stride/Sprint + activated access products; hides `DRAFT`/unpriced) | Public |
| `GET` | `/addons` | Public active add-ons from `addon_catalog` | Public |
| `GET` | `/promotions/active` | Active public offers (`is_demo` flagged) | Public |
| `POST` | `/promotions/validate` | Validate promo code against plan type, plan code, min purchase, max discount, and `BONUS_MONTHS` incompatibility | Public (rate limited) |
| `GET/POST/PATCH` | `/admin/benefits`, `/admin/membership-plans`, `/admin/membership-plans/:planId/terms`, `/admin/promotions` | Manage catalog plans (`TIME_BASED \| WEEKLY_PASS \| DAILY_PASS \| VISIT_BASED`), terms, prices, draft activation (requires non-null price >= 0), and promo eligibility | `plans:manage` / `promotions:manage` |
| `GET` | `/subscriptions/me` | Current & historical subscriptions/access passes + immutable snapshot + visit balance & ledger | `MEMBER` |
| `POST` | `/subscriptions/checkout` | Guest/member checkout (`Idempotency-Key` required; `409 SIGN_IN_REQUIRED` if guest email matches existing `VERIFIED` account; rejects `DRAFT`/unpriced items) | Public / Authenticated |
| `POST` | `/subscriptions/me/renew` | Start renewal checkout (rejected on `DAILY_PASS`; `WEEKLY_PASS` never auto-renews) | `MEMBER` |
| `POST` | `/subscriptions/me/change-plan` | Upgrade (time-prorated OR visit-value rule per `site_settings`) or schedule downgrade (TIME_BASED/VISIT_BASED) | `MEMBER` |
| `GET/POST` | `/admin/subscriptions` | Filter or manually assign subscriptions/passes (including Reception POS) | `subscriptions:read` / `write` |
| `POST` | `/admin/subscriptions/:id/status` | Suspend / reactivate / cancel / extend (reason required -> `AuditLog`) | `subscriptions:override` |
| `POST` | `/admin/subscriptions/lifecycle-sweep` | Trigger idempotent `SCHEDULED -> ACTIVE` and `ACTIVE -> EXPIRED` transition sweep | `subscriptions:override` |
| `GET` | `/admin/subscriptions/:id/visit-ledger` | Inspect immutable visit history | `subscriptions:read` |
| `POST` | `/admin/subscriptions/:id/visit-adjustments` | Audited +/- visit adjustment or reversal | `subscriptions:override` |

### 2.5 Digital Cards & Credentials
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/cards/me` | Digital card metadata + opaque QR payload & barcode (zero PII) | `MEMBER` |
| `POST` | `/cards/me/rotate` | Revoke old credential and issue fresh token | `MEMBER` |
| `POST` | `/admin/members/:id/card/revoke` | Revoke lost/shared credential immediately | `cards:manage` |

### 2.6 Payments & Webhooks (D5 & Correction D)
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/payments/me` | Member's payment history | `MEMBER` |
| `GET` | `/payments/:id/status` | Poll payment status (never triggers activation!) | Owner / `payments:read` |
| `POST` | `/payments/:id/mock-complete` | **DEMO ONLY:** Simulate `SUCCEEDED \| FAILED \| PENDING \| CANCELLED` (disabled outside `mock` mode) | Checkout token / Authenticated |
| `POST` | `/payments/:id/receipt` | Upload InstaPay / bank proof to private Storage bucket (`PENDING_VERIFICATION`) | Owner / `MEMBER` |
| `POST` | `/payments/webhooks/:provider` | Raw-body HMAC-verified idempotent webhook handler | Provider Signature |
| `GET` | `/admin/payments` | Filter transactions (purpose, provider, status, date, branch) | `payments:read` |
| `POST` | `/admin/payments/:id/verify-manual` | Approve/reject manual transfer (audited; triggers fulfillment via exclusive-arc FK) | `payments:verify` |
| `POST` | `/admin/payments/:id/refund` | Refund payment (audited) | `payments:refund` |

### 2.7 Reception, Access Control & Attendance (D4)
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `POST` | `/reception/check-in` | **Atomic Check-In:** checks `Idempotency-Key`, open attendance session (`ALREADY_CHECKED_IN` without debit), active sub, entitlements, visits & `same_day_reentry_consumes_visit` policy | `reception:checkin` |
| `POST` | `/reception/check-out/:attendanceId` | Close open attendance session so legitimate re-entry works cleanly | `reception:checkin` |
| `GET` | `/reception/lookup?q=` | Fast search by name, phone, member number | `reception:checkin` |
| `GET` | `/reception/feed` | Latest granted, `ALREADY_CHECKED_IN`, and denied events | `reception:checkin` |
| `GET` | `/attendance/me` | Member attendance history | `MEMBER` |
| `GET` | `/admin/attendance`, `/admin/attendance/export` | Filterable attendance log + CSV export | `attendance:read` |
| `POST` | `/admin/attendance/:id/correct` | Audited correction note / checkout timestamp fix | `attendance:correct` |
| `GET` | `/admin/access-logs` | All scan attempts including denied reasons | `access_logs:read` |

### 2.8 Trainers & 3-Level Personal Training (Correction C)
| Method | Endpoint | Purpose | Auth / Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/trainers`, `/trainers/:slug` | Public coach directory & profile | Public |
| `GET/POST/PATCH` | `/admin/trainers` | Manage trainer profiles, capacity, photos | `trainers:manage` |
| `GET` | `/pt/plans` | Public PT packages | Public |
| `POST` | `/pt/checkout` | Purchase PT package (optional preferred `trainerId`) | `MEMBER` / Guest |
| `GET` | `/pt/me` | Member's PT packages, primary coach, package coaches, sessions | `MEMBER` |
| `POST` | `/admin/pt/assign-trainer` | Assign/change `PRIMARY` or `SECONDARY` coach (preserves history) | `pt:assign` |
| `PATCH` | `/admin/pt/packages/:id/trainer` | Assign/change trainer for a specific PT package | `pt:assign` |
| `GET` | `/trainer/dashboard` | Assigned members, today's/upcoming sessions (no financial data) | `TRAINER` (own scope) |
| `GET/PUT` | `/trainer/availability` | Manage trainer weekly working hours | `TRAINER` (own scope) |
| `POST` | `/pt/sessions` | Book PT session (optional `trainerId` override for substitutes/specialists) | `MEMBER` / `TRAINER` / `pt:manage` |
| `PATCH` | `/pt/sessions/:id/reschedule` | Reschedule session respecting cutoff | Owner / Session `TRAINER` / `pt:manage` |
| `POST` | `/pt/sessions/:id/complete` | Atomic completion: debit 1 session in `PtSessionLedger`, save notes | Session `TRAINER` / `pt:manage` |
| `POST` | `/pt/sessions/:id/cancel` | Free cancel before `pt_cancel_cutoff_hours` (default 12h) or late debit | Owner / Session `TRAINER` / `pt:manage` |

### 2.9 Classes, CRM, Store, Inventory, Orders & POS
- **Classes**: `GET /classes/schedule`, `POST /classes/instances/:id/book`, `DELETE /classes/bookings/:id`, `GET/POST/PATCH /admin/classes`.
- **CRM**: `POST /leads/public`, `GET /admin/crm/leads`, `POST/PATCH /admin/crm/leads/:id`, `GET /admin/crm/members/:id/timeline`, `POST /admin/crm/activities`, `GET /admin/crm/segments/:segmentKey`.
- **Store/Inventory/Orders/POS**: `GET /store/products`, `GET /store/products/:slug`, `GET/POST/PATCH /admin/store/*`, `GET /admin/inventory`, `POST /admin/inventory/adjustments`, `GET /admin/inventory/:variantId/movements`, `GET/POST/PATCH/DELETE /cart`, `POST /orders/checkout`, `GET /orders/me`, `GET /admin/orders`, `POST /admin/orders/:id/status`, `POST /pos/sales`.

### 2.10 Notifications, Reports, Staff (`staff_roles`), Settings & Audit (Correction B)
- `GET/PATCH /notifications/me`
- `GET /admin/reports/overview`, `GET /admin/reports/:domain` (`memberships | attendance | trainers | store | finance | crm`)
- `GET/POST/PATCH /admin/staff` (accepts **`roleIds: string[]`** for multi-role assignment + `overrides: { permissionKey, effect }[]`)
- `GET /admin/roles`, `GET /admin/audit-logs`, `GET/PATCH /admin/settings` (editable D4 business policies — audited)
