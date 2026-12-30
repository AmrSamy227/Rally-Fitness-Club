# RALLY Fitness Club — Database Design (PostgreSQL + Prisma)

> **Engine:** Supabase PostgreSQL 15+  
> **ORM:** Prisma ORM (with raw SQL `SELECT ... FOR UPDATE` helpers inside `$transaction` for contended balances)  
> **Conventions:** `snake_case` tables/columns, UUID PKs (`gen_random_uuid()`), UTC `timestamptz`, exact `DECIMAL(10,2)` for `EGP` amounts (never `FLOAT`).  
> **Locked Corrections Incorporated:** D3 (`branches` vs `marketing_locations`), D4 (configurable policies + open-session check-in), A (`identity_status`), B (`staff_roles` M2M), C (3-level PT/trainer model), D (exclusive-arc FKs on `payment_transactions`), E (Prisma DB role vs PostgREST RLS).

---

## 1. Enums vs. Lookup Tables

- **PostgreSQL Enums** for code-governed state machines: `identity_status`, `subscription_status`, `payment_status`, `payment_purpose`, `order_status`, `lead_status`, `pt_session_status`, `assignment_type`, `location_status`, `ledger_entry_type`, `credential_status`, `access_decision`, `training_mode`, `override_effect`, `note_visibility`.
- **Lookup / Configuration Tables** for admin-editable business data: `roles`, `permissions`, `branches`, `marketing_locations`, `benefits`, `membership_plans`, `plan_entitlements`, `pt_plans`, `class_types`, `product_categories`, `promotions`, `site_settings`.

---

## 2. Core Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
  BRANCH ||--o| MARKETING_LOCATION : "optional_linked_site"
  BRANCH ||--o{ SUBSCRIPTION : "home_branch"
  BRANCH ||--o{ ATTENDANCE_RECORD : "access_at"
  BRANCH ||--o{ CLASS_SCHEDULE : "hosts"
  BRANCH ||--o{ ORDER : "pickup_at"

  MEMBER_PROFILE ||--o{ SUBSCRIPTION : "holds"
  MEMBER_PROFILE ||--o{ MEMBER_ADDON : "purchases"
  MEMBER_PROFILE ||--o{ ACCESS_CREDENTIAL : "owns"
  MEMBER_PROFILE ||--o{ ATTENDANCE_RECORD : "logs"
  MEMBER_PROFILE ||--o{ TRAINER_ASSIGNMENT : "primary_or_secondary"
  MEMBER_PROFILE ||--o{ MEMBER_PT_PACKAGE : "purchases"
  MEMBER_PROFILE ||--o{ CLASS_BOOKING : "books"
  MEMBER_PROFILE ||--o{ ORDER : "places"
  MEMBER_PROFILE ||--o{ PAYMENT_TRANSACTION : "pays"
  MEMBER_PROFILE ||--o{ CRM_ACTIVITY : "timeline"

  STAFF_PROFILE ||--o{ STAFF_ROLE : "assigned"
  ROLE ||--o{ STAFF_ROLE : "held_by"
  ROLE ||--o{ ROLE_PERMISSION : "grants"
  PERMISSION ||--o{ ROLE_PERMISSION : "mapped"
  STAFF_PROFILE ||--o{ STAFF_PERMISSION_OVERRIDE : "overrides"
  STAFF_PROFILE ||--o| TRAINER_PROFILE : "optional_coach"

  MEMBERSHIP_PLAN ||--o{ PLAN_ENTITLEMENT : "includes"
  BENEFIT ||--o{ PLAN_ENTITLEMENT : "defines"
  MEMBERSHIP_PLAN ||--o{ SUBSCRIPTION : "instance_of"
  SUBSCRIPTION ||--o| VISIT_BALANCE : "tracks"
  VISIT_BALANCE ||--o{ VISIT_LEDGER : "immutable_history"
  SUBSCRIPTION ||--o{ SUBSCRIPTION_HISTORY : "transitions"

  SUBSCRIPTION ||--o{ PAYMENT_TRANSACTION : "exclusive_arc_sub"
  MEMBER_PT_PACKAGE ||--o{ PAYMENT_TRANSACTION : "exclusive_arc_pt"
  ORDER ||--o{ PAYMENT_TRANSACTION : "exclusive_arc_order"
  MEMBER_ADDON ||--o{ PAYMENT_TRANSACTION : "exclusive_arc_addon"

  ACCESS_CREDENTIAL ||--o{ ACCESS_LOG : "scanned"
  ATTENDANCE_RECORD ||--o| VISIT_LEDGER : "max_one_debit"

  TRAINER_PROFILE ||--o{ TRAINER_ASSIGNMENT : "coaches"
  TRAINER_PROFILE ||--o{ TRAINER_AVAILABILITY : "works"
  TRAINER_PROFILE ||--o{ MEMBER_PT_PACKAGE : "package_coach"
  TRAINER_PROFILE ||--o{ PT_SESSION : "delivers_session"
  PT_PLAN ||--o{ MEMBER_PT_PACKAGE : "instance_of"
  MEMBER_PT_PACKAGE ||--o{ PT_SESSION : "consumes"
  MEMBER_PT_PACKAGE ||--o{ PT_SESSION_LEDGER : "immutable_history"

  CLASS_TYPE ||--o{ CLASS_SCHEDULE : "template"
  CLASS_SCHEDULE ||--o{ CLASS_INSTANCE : "occurrence"
  CLASS_INSTANCE ||--o{ CLASS_BOOKING : "reserves"

  PRODUCT_CATEGORY ||--o{ PRODUCT : "groups"
  PRODUCT ||--o{ PRODUCT_VARIANT : "has"
  PRODUCT_VARIANT ||--|| INVENTORY_ITEM : "tracks"
  INVENTORY_ITEM ||--o{ STOCK_MOVEMENT : "immutable_history"
  ORDER ||--o{ ORDER_ITEM : "contains"
  PRODUCT_VARIANT ||--o{ ORDER_ITEM : "sold_as"

  PAYMENT_TRANSACTION ||--o{ PAYMENT_ATTEMPT : "tries"
  PAYMENT_TRANSACTION ||--o{ WEBHOOK_EVENT : "reconciles"
  PAYMENT_TRANSACTION ||--o{ REFUND : "reverses"

  LEAD ||--o{ CRM_ACTIVITY : "tracks"
  LEAD }o--o| MEMBER_PROFILE : "converts_to"
```

---

## 3. Domain-by-Domain Schema Specification

### 3.1 Branches vs. Marketing Locations (D3)
| Table | Key Columns & Purpose |
| :--- | :--- |
| **`branches`** *(Operational Only)* | `id (uuid PK)`, `code (unique)`, `name`, `city`, `address`, `phone`, `hours_json`, `amenities_json`, `is_active`. **Seed rule:** Seed **only 1 operational demo branch** (`RALLY Flagship — New Cairo`). Proposed sites are NEVER inserted here. |
| **`marketing_locations`** *(Public Showcase Only)* | `id (uuid PK)`, `slug (unique, canonical e.g. zayed-october)`, `name`, `city`, `region`, `display_address`, `lat`, `lng`, `location_status (OPEN \| COMING_SOON \| PROPOSED)`, `operational_branch_id (uuid unique nullable FK -> branches)`, `hours_label`, `amenities_preview (text[])`, `image_url`, `sort_order`, `is_public`. Powers `/locations` and the interactive map without polluting operational Admin dropdowns or ledgers. |

### 3.2 Identity, Multi-Role Staff & RBAC (Corrections A & B)
| Table | Key Columns & Constraints |
| :--- | :--- |
| `roles` | `id (uuid PK)`, `key (unique)` (`OWNER_SUPER_ADMIN`, `GYM_MANAGER`, `ADMIN`, `RECEPTIONIST`, `CRM_SALES`, `TRAINER`, `STORE_MANAGER`, `STORE_EMPLOYEE`, `FINANCE`, `MEMBER`), `label`, `is_system`. |
| `permissions` | `id (uuid PK)`, `key (unique, domain:action)`, `domain`, `description`. |
| `role_permissions` | `role_id (FK)`, `permission_id (FK)` — Composite PK. |
| `member_profiles` | `id (uuid PK)`, `member_number (unique, RLY-2026-XXXXX)`, `auth_user_id (uuid unique nullable)`, `identity_status (PROVISIONAL \| VERIFIED)`, `email_normalized (unique)`, `email_verified_at (nullable)`, `phone_normalized (unique nullable, 01[0125]XXXXXXXX)`, `full_name`, `avatar_url`, `home_branch_id (FK branches)`, `training_mode (INDEPENDENT \| WITH_TRAINER)`, `date_of_birth`, `emergency_contact`, `status (ACTIVE \| SUSPENDED \| ARCHIVED)`, `marketing_consent`, `created_at`, `updated_at`. |
| `staff_profiles` | `id (uuid PK)`, `auth_user_id (uuid unique not null)`, `email_normalized (unique)`, `full_name`, `phone`, `default_branch_id (FK branches nullable)`, `status (ACTIVE \| SUSPENDED \| OFFBOARDED)`, `created_at`. *(No single `role_id` column — roles live in `staff_roles`.)* |
| **`staff_roles`** *(M2M — Correction B)* | `staff_id (FK staff_profiles)`, `role_id (FK roles)`, `assigned_by_staff_id (FK nullable)`, `assigned_at` — Composite PK `(staff_id, role_id)`. Supports staff holding multiple roles (e.g. `RECEPTIONIST` + `STORE_EMPLOYEE`). |
| `staff_permission_overrides` | `staff_id (FK)`, `permission_id (FK)`, `effect (ALLOW \| DENY)`, `reason`, `updated_by_staff_id (FK)`, `updated_at` — Composite PK `(staff_id, permission_id)`. **`DENY` always wins.** |
| `trainer_profiles` | `id (uuid PK)`, `staff_id (uuid unique FK staff_profiles)`, `slug (unique)`, `first_name`, `last_name`, `bio`, `specialties (text[])`, `qualifications (text[])`, `years_experience (int)`, `avatar_url`, `max_active_clients (int)`, `is_public (bool)`, `is_nutrition_coach (bool)`, `status (ACTIVE \| INACTIVE)`. |

### 3.3 Expanded Membership Catalog, Access Products, Add-Ons & Visit Ledger (D4)
Canonical initial catalog preserves **Pace**, **Stride** (`is_featured = true`), and **Sprint** exactly as defined in the existing frontend (`1m`, `3m`, `12m` terms, 4 benefit groups, 19 benefits, 57 entitlements, 4 add-ons, and 10 demo promotions). Three flexible access-product categories (`WEEKLY_PASS`, `DAILY_PASS`, `VISIT_BASED`) extend the catalog as `DRAFT` (`is_active = false`, `is_public = false`, `price_egp = NULL`) until commercial pricing and terms are approved.

| Table | Key Columns & Constraints |
| :--- | :--- |
| `benefits` | `id (uuid PK)`, `code (unique)`, `name`, `group_name`, `description`, `requires_amenity (nullable)`, `is_active`, `sort_order`. |
| `membership_plans` | `id (uuid PK)`, `code (unique)`, `name`, `tagline`, `description`, `plan_type (TIME_BASED \| WEEKLY_PASS \| DAILY_PASS \| VISIT_BASED)`, `catalog_status (DRAFT \| ACTIVE \| ARCHIVED)`, `daily_validity_mode (BUSINESS_DAY \| ROLLING_24H nullable)`, `activation_policy (IMMEDIATE_ON_PAYMENT \| SCHEDULED_START \| FIRST_CHECKIN)`, `class_eligibility_mode (NONE \| LIMITED \| UNLIMITED)`, `auto_renew_allowed (bool)`, `same_day_reentry_allowed (bool)`, `allowed_branch_ids (uuid[] — empty = all active operational branches)`, `is_featured`, `is_public`, `is_active`, `is_demo`, `sort_order`, `terms_json`. |
| **`membership_plan_terms`** | `id (uuid PK)`, `plan_id (FK -> membership_plans)`, `term_code`, `label`, `billing_period (MONTHLY \| QUARTERLY \| SEMIANNUAL \| ANNUAL \| CUSTOM)`, `duration_days (int nullable CHECK > 0)`, `included_visits (int nullable CHECK > 0)`, `price_egp (decimal nullable CHECK >= 0)`, `promo_price_egp (decimal nullable CHECK >= 0)`, `is_active`, `is_public`, `is_demo`, `sort_order`. `UNIQUE(plan_id, term_code)`. Separating terms from plans keeps Pace/Stride/Sprint as 3 canonical rows while allowing configurable weekly/daily/visit pack quantities (e.g., 5, 10, 20 or any future count) with zero schema changes. |
| `plan_entitlements` | `plan_id (FK)`, `benefit_id (FK)`, `is_included (bool)`, `value_label`, `quota_per_month (int nullable)` — Composite PK. |
| **`addon_catalog`** | `id (uuid PK)`, `code (unique)`, `name`, `description`, `price_egp (decimal CHECK >= 0)`, `per_label`, `requires_amenity (nullable)`, `is_active`, `is_demo`, `sort_order`. Preserves `sauna` (150), `inbody` (200), `guest` (120), `locker` (180). |
| `subscriptions` | `id (uuid PK)`, `member_id (FK)`, `plan_id (FK)`, `plan_term_id (FK -> membership_plan_terms)`, `plan_type (TIME_BASED \| WEEKLY_PASS \| DAILY_PASS \| VISIT_BASED)`, `home_branch_id (FK branches)`, `allowed_branch_ids (uuid[])`, `status (PENDING_PAYMENT \| PAID \| SCHEDULED \| ACTIVE \| EXHAUSTED \| EXPIRED \| SUSPENDED \| CANCELLED \| REFUNDED)`, `starts_at`, `ends_at`, `activated_at (nullable)`, `price_paid_egp`, `credit_applied_egp (default 0)`, `promo_code_applied (nullable)`, `auto_renew (bool)`, `previous_subscription_id (FK nullable)`, **`plan_snapshot_json (jsonb not null — immutable purchase-time snapshot)`**, `suspended_at`, `suspended_reason`, `cancelled_at`, `refunded_at`, `created_at`. Partial unique index `uniq_active_time_subscription_per_member ON subscriptions(member_id) WHERE status = 'ACTIVE' AND plan_type = 'TIME_BASED'`. |
| `member_addons` | `id (uuid PK)`, `member_id (FK)`, `branch_id (FK branches)`, `addon_id (FK nullable -> addon_catalog)`, `addon_code`, `label`, `quantity (CHECK > 0)`, `price_egp (CHECK >= 0)`, `status (PENDING_PAYMENT \| ACTIVE \| USED \| EXPIRED \| CANCELLED)`, `expires_at`, `created_at`. |
| `subscription_history` | *(Append-only trigger w/ `SET search_path = ''`)* `id (uuid PK)`, `subscription_id (FK)`, `from_status`, `to_status`, `change_type`, `actor_id`, `reason`, `metadata_json`, `created_at`. |
| `visit_balances` | `id (uuid PK)`, `subscription_id (uuid unique FK)`, `member_id (FK)`, `visits_total (int CHECK >= 0)`, `visits_remaining (int CHECK >= 0)`, `updated_at`. Separate from PT session balances. |
| `visit_ledger` | *(Append-only trigger w/ `SET search_path = ''`)* `id (uuid PK)`, `visit_balance_id (FK)`, `member_id (FK)`, `subscription_id (FK)`, `entry_type (ALLOCATION \| CHECKIN_DEBIT \| ADMIN_ADJUSTMENT \| REVERSAL)`, `delta (int)`, `balance_after (int CHECK >= 0)`, `attendance_id (uuid nullable — FK added in Phase 05)`, `actor_staff_id (FK nullable)`, `idempotency_key (unique nullable)`, `reason`, `created_at`. |

### 3.4 Access Credentials, Access Logs & Attendance (D4)
| Table | Key Columns & Constraints |
| :--- | :--- |
| `access_credentials` | `id (uuid PK)`, `member_id (FK)`, `token_prefix (indexed, 8 chars)`, `token_hash (unique, SHA-256 of 32-byte random secret)`, `barcode_value (unique, opaque numeric code)`, `status (ACTIVE \| REVOKED \| REPLACED)`, `issued_at`, `revoked_at`, `revoked_reason`. |
| `access_points` | `id (uuid PK)`, `branch_id (FK branches)`, `name`, `required_entitlement_code (nullable)`, `is_active`. |
| `attendance_records` | `id (uuid PK)`, `member_id (FK)`, `subscription_id (FK)`, `branch_id (FK branches)`, `access_point_id (FK)`, `credential_type (QR \| BARCODE \| MANUAL)`, `checked_in_at`, `checked_out_at (nullable)`, `reception_staff_id (FK nullable)`, `is_corrected (bool)`, `correction_note`. |
| `access_logs` | *(Append-only, includes denied & duplicate scans)* `id (uuid PK)`, `branch_id (FK branches)`, `access_point_id (FK)`, `credential_id (FK nullable)`, `member_id (FK nullable)`, `raw_method (QR \| BARCODE \| MANUAL)`, `decision (GRANTED \| ALREADY_CHECKED_IN \| DENIED)`, `denial_reason (nullable)`, `reception_staff_id (FK nullable)`, `attendance_id (FK nullable)`, `created_at`. |

### 3.5 Personal Training & 3-Level Trainer Relationships (Correction C)
| Table | Key Columns & Constraints |
| :--- | :--- |
| `trainer_availability` | `id (uuid PK)`, `trainer_id (FK)`, `day_of_week (0..6)`, `start_time (time)`, `end_time (time)`, `branch_id (FK branches)`, `is_active`. |
| **`trainer_assignments`** *(Level 1: Member's Coach History)* | `id (uuid PK)`, `member_id (FK)`, `trainer_id (FK)`, `assignment_type (PRIMARY \| SECONDARY)`, `is_active (bool)`, `started_at`, `ended_at (nullable)`, `ended_reason`, `assigned_by_staff_id (FK)`. **Partial unique index:** `UNIQUE(member_id) WHERE is_active = true AND assignment_type = 'PRIMARY'` (keeps 1 primary coach initially while allowing future secondary/specialist coaches). |
| `pt_plans` | `id (uuid PK)`, `code (unique)`, `name`, `sessions_included (int)`, `validity_days (int)`, `price_egp`, `is_active`. |
| **`member_pt_packages`** *(Level 2: Package Coach)* | `id (uuid PK)`, `member_id (FK)`, `pt_plan_id (FK)`, `assigned_trainer_id (uuid nullable FK trainer_profiles)`, `sessions_total (int)`, `sessions_used (int)`, `sessions_remaining (int CHECK >= 0)`, `starts_at`, `expires_at`, `status (PENDING_PAYMENT \| ACTIVE \| EXHAUSTED \| EXPIRED \| CANCELLED)`. *(No circular `payment_id` FK.)* |
| **`pt_sessions`** *(Level 3: Individual Session Coach)* | `id (uuid PK)`, `pt_package_id (FK)`, `member_id (FK)`, `trainer_id (uuid not null FK trainer_profiles)` *(defaults to package/primary trainer; supports substitutes)*, `branch_id (FK branches)`, `scheduled_start`, `scheduled_end`, `status (SCHEDULED \| COMPLETED \| CANCELLED_FREE \| CANCELLED_LATE \| NO_SHOW)`, `completed_at`, `session_notes`, `progress_notes (trainer+admin only)`, `created_at`. |
| `pt_session_ledger` | *(Append-only)* `id (uuid PK)`, `pt_package_id (FK)`, `pt_session_id (FK nullable)`, `entry_type (ALLOCATION \| SESSION_COMPLETED \| LATE_CANCEL_DEBIT \| NO_SHOW_DEBIT \| ADMIN_ADJUSTMENT \| REVERSAL)`, `delta (int)`, `balance_after (int)`, `actor_staff_id (FK nullable)`, `idempotency_key (unique nullable)`, `reason`, `created_at`. |

### 3.6 Classes, Store, Inventory & Unified POS
- `class_types`, `class_schedules` (`branch_id FK branches`), `class_instances` (`UNIQUE(schedule_id, class_date)`), `class_bookings` (`UNIQUE(class_instance_id, member_id)`).
- `product_categories`, `products`, `product_variants` (`sku unique`), `inventory_items` (`variant_id`, `branch_id FK branches`, `stock_on_hand >= 0`, `stock_reserved >= 0`, `low_stock_threshold`), `stock_movements` (append-only, `idempotency_key unique nullable`).
- `carts`, `cart_items`, `orders` (`channel: ONLINE | POS`, `branch_id FK branches`, `member_id nullable`, no circular `payment_id` FK), `order_items` (`unit_price_egp` snapshot, `quantity > 0`).

### 3.7 Payments with Exclusive-Arc Foreign Keys (Correction D)
| Table | Key Columns & Constraints |
| :--- | :--- |
| `promotions` | `id (uuid PK)`, `code (unique upper)`, `category`, `title`, `badge`, `summary`, `terms`, `discount_label`, `scope (MEMBERSHIP \| PT \| STORE \| ALL)`, `discount_type (PERCENT \| FIXED_EGP \| BONUS_MONTHS)`, `discount_value (decimal CHECK >= 0)`, `min_purchase_egp (decimal nullable)`, `max_discount_egp (decimal nullable)`, `applicable_plan_types (plan_type[] — default ['TIME_BASED'])`, `applicable_plan_codes (text[] — empty = all eligible)`, `max_redemptions (int nullable)`, `redemptions_count (int CHECK >= 0)`, `starts_at`, `ends_at`, `is_active`, `is_demo (bool)`. **`BONUS_MONTHS` is strictly forbidden on `WEEKLY_PASS`, `DAILY_PASS`, and `VISIT_BASED` products.** |
| **`payment_transactions`** | `id (uuid PK)`, `reference (unique)`, `purpose (MEMBERSHIP \| PT_PACKAGE \| STORE_ORDER \| POS_SALE \| ADDON)`, **`subscription_id (uuid nullable FK -> subscriptions)`**, **`pt_package_id (uuid nullable FK -> member_pt_packages)`**, **`order_id (uuid nullable FK -> orders)`**, **`addon_purchase_id (uuid nullable FK -> member_addons)`**, `member_id (uuid nullable FK -> member_profiles)`, `branch_id (uuid FK -> branches)`, `provider (MOCK_SANDBOX \| PAYMOB \| KASHIER \| MANUAL_TRANSFER \| RECEPTION_POS)`, `method (CARD \| WALLET \| INSTAPAY \| BANK_TRANSFER \| CASH \| DEMO_SIM)`, `amount_egp (decimal)`, `currency (default 'EGP')`, `status (PENDING \| PENDING_VERIFICATION \| SUCCEEDED \| FAILED \| CANCELLED \| REFUNDED \| PARTIALLY_REFUNDED)`, `is_simulated (bool)`, `receipt_storage_path (nullable)`, `verified_by_staff_id (FK nullable)`, `verified_at`, `paid_at`, `created_at`. |
| `payment_attempts` | `id (uuid PK)`, `payment_id (FK)`, `provider_checkout_id`, `checkout_url`, `status`, `failure_reason`, `raw_metadata_json`, `created_at`. |
| `webhook_events` | `id (uuid PK)`, `provider`, `provider_event_id`, `payment_id (FK nullable)`, `signature_valid (bool)`, `payload_json`, `processed_at`, `processing_error`, `created_at`. **`UNIQUE(provider, provider_event_id)`**. |
| `refunds` | `id (uuid PK)`, `payment_id (FK)`, `amount_egp`, `reason`, `status (REQUESTED \| SUCCEEDED \| FAILED)`, `provider_refund_id`, `initiated_by_staff_id (FK)`, `created_at`. |

**Exclusive-Arc PostgreSQL Constraint (Zero Polymorphic UUIDs, Zero Circular FKs):**
```sql
ALTER TABLE payment_transactions
  ADD CONSTRAINT chk_payment_exclusive_arc CHECK (
    (
      (subscription_id   IS NOT NULL)::int +
      (pt_package_id     IS NOT NULL)::int +
      (order_id          IS NOT NULL)::int +
      (addon_purchase_id IS NOT NULL)::int
    ) = 1
    AND (
      (purpose = 'MEMBERSHIP'  AND subscription_id   IS NOT NULL) OR
      (purpose = 'PT_PACKAGE'  AND pt_package_id     IS NOT NULL) OR
      (purpose IN ('STORE_ORDER', 'POS_SALE') AND order_id IS NOT NULL) OR
      (purpose = 'ADDON'       AND addon_purchase_id IS NOT NULL)
    )
  );
```
This guarantees **real FK referential integrity**, supports multiple payment attempts/refunds per subscription or order cleanly, and keeps Prisma relations strictly acyclic!

### 3.8 CRM, Communications & Governance
- `leads`, `crm_activities` (`visibility: ALL_STAFF | CRM_ADMIN | ADMIN_FINANCE`), `notifications`, `email_delivery_logs`, `notification_preferences`, `audit_logs` (append-only), `idempotency_keys`, `site_settings`.

---

## 4. Critical Partial & Composite Indexes (`supabase-postgres-best-practices`)
```sql
-- Open attendance session guard (D4: prevents duplicate check-in without rigid timer!)
CREATE UNIQUE INDEX uniq_open_attendance_per_member
  ON attendance_records(member_id) WHERE checked_out_at IS NULL;

-- At most 1 visit debit per attendance record
CREATE UNIQUE INDEX uniq_checkin_debit_per_attendance
  ON visit_ledger(attendance_id) WHERE entry_type = 'CHECKIN_DEBIT' AND attendance_id IS NOT NULL;

-- 1 primary active coach per member (allows secondary/specialist assignments)
CREATE UNIQUE INDEX uniq_primary_active_trainer
  ON trainer_assignments(member_id) WHERE is_active = true AND assignment_type = 'PRIMARY';

-- Operational partial indexes
CREATE INDEX idx_subs_expiring_active ON subscriptions(ends_at) WHERE status = 'ACTIVE';
CREATE INDEX idx_leads_open_followup ON leads(next_follow_up_at) WHERE status IN ('NEW','CONTACTED','INTERESTED','TRIAL_REQUESTED');
CREATE INDEX idx_payments_pending_verify ON payment_transactions(created_at) WHERE status = 'PENDING_VERIFICATION';
CREATE INDEX idx_low_stock ON inventory_items(variant_id) WHERE stock_on_hand <= low_stock_threshold;
```
Also index all foreign keys (`*_id`) and add `pg_trgm` GIN indexes on `member_profiles.full_name`, `products.name`, and `leads.full_name`.

---

## 5. Supabase RLS & Prisma Database Role Notes (Correction E)
- Supabase's default `postgres` role has **`BYPASSRLS`**, so enabling RLS alone does **not** restrict Prisma queries running as `postgres`.
- **Migrations (`DIRECT_URL`)**: privileged owner role, used strictly during deployment migrations.
- **Prisma Runtime (`DATABASE_URL`)**: dedicated least-privilege role **`rally_api_role`** (CRUD only, no DDL, no superuser, no `auth` writes). Express RBAC is the **mandatory primary** authorization layer.
- **Supabase Data API (PostgREST)**: RLS enabled on **every `public` table** with default-deny policies for `anon` and `authenticated` so client bundles cannot bypass Express.
- **Optional future defense-in-depth for Prisma**: Provision `rally_api_rls_role` (`NOBYPASSRLS`) and inject transaction-scoped `SET LOCAL` session settings inside `prisma.$transaction()` so policies remain PgBouncer-safe.
