-- RALLY Fitness Club — Phase 04 Expanded Membership Catalog, Access Products & Payments
-- Preserves canonical Pace / Stride / Sprint catalog while adding WEEKLY_PASS, DAILY_PASS, VISIT_BASED.
-- Includes Exclusive-Arc FK constraint on payment_transactions, append-only triggers (SET search_path = ''),
-- least-privilege rally_api_role grants, and default-deny RLS on all 15 new tables (total 27 public app tables).

-- 1. Enums
CREATE TYPE "plan_type" AS ENUM ('TIME_BASED', 'WEEKLY_PASS', 'DAILY_PASS', 'VISIT_BASED');
CREATE TYPE "catalog_status" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
CREATE TYPE "billing_period" AS ENUM ('MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL', 'CUSTOM');
CREATE TYPE "daily_validity_mode" AS ENUM ('BUSINESS_DAY', 'ROLLING_24H');
CREATE TYPE "activation_policy" AS ENUM ('IMMEDIATE_ON_PAYMENT', 'SCHEDULED_START', 'FIRST_CHECKIN');
CREATE TYPE "class_eligibility_mode" AS ENUM ('NONE', 'LIMITED', 'UNLIMITED');
CREATE TYPE "subscription_status" AS ENUM (
  'PENDING_PAYMENT',
  'PAID',
  'SCHEDULED',
  'ACTIVE',
  'EXHAUSTED',
  'EXPIRED',
  'SUSPENDED',
  'CANCELLED',
  'REFUNDED'
);
CREATE TYPE "addon_status" AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'USED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "visit_ledger_entry_type" AS ENUM ('ALLOCATION', 'CHECKIN_DEBIT', 'ADMIN_ADJUSTMENT', 'REVERSAL');
CREATE TYPE "promotion_scope" AS ENUM ('MEMBERSHIP', 'PT', 'STORE', 'ALL');
CREATE TYPE "discount_type" AS ENUM ('PERCENT', 'FIXED_EGP', 'BONUS_MONTHS');
CREATE TYPE "payment_purpose" AS ENUM ('MEMBERSHIP', 'PT_PACKAGE', 'STORE_ORDER', 'POS_SALE', 'ADDON');
CREATE TYPE "payment_provider" AS ENUM ('MOCK_SANDBOX', 'PAYMOB', 'KASHIER', 'MANUAL_TRANSFER', 'RECEPTION_POS');
CREATE TYPE "payment_method" AS ENUM ('CARD', 'WALLET', 'INSTAPAY', 'BANK_TRANSFER', 'CASH', 'DEMO_SIM');
CREATE TYPE "payment_status" AS ENUM (
  'PENDING',
  'PENDING_VERIFICATION',
  'SUCCEEDED',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
  'PARTIALLY_REFUNDED'
);
CREATE TYPE "refund_status" AS ENUM ('REQUESTED', 'SUCCEEDED', 'FAILED');

-- 2. Catalog Tables
CREATE TABLE "benefits" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "group_name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "requires_amenity" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "benefits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "benefits_code_key" UNIQUE ("code")
);
CREATE INDEX "idx_benefits_group_sort" ON "benefits"("group_name", "sort_order");

CREATE TABLE "membership_plans" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "tagline" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "plan_type" "plan_type" NOT NULL,
  "catalog_status" "catalog_status" NOT NULL DEFAULT 'DRAFT',
  "daily_validity_mode" "daily_validity_mode",
  "activation_policy" "activation_policy" NOT NULL DEFAULT 'IMMEDIATE_ON_PAYMENT',
  "class_eligibility_mode" "class_eligibility_mode" NOT NULL DEFAULT 'NONE',
  "auto_renew_allowed" BOOLEAN NOT NULL DEFAULT false,
  "same_day_reentry_allowed" BOOLEAN NOT NULL DEFAULT false,
  "allowed_branch_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  "is_featured" BOOLEAN NOT NULL DEFAULT false,
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "is_demo" BOOLEAN NOT NULL DEFAULT false,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "terms_json" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "membership_plans_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "membership_plans_code_key" UNIQUE ("code")
);
CREATE INDEX "idx_membership_plans_public_active_sort" ON "membership_plans"("is_public", "is_active", "sort_order");
CREATE INDEX "idx_membership_plans_type" ON "membership_plans"("plan_type");

CREATE TABLE "membership_plan_terms" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "plan_id" UUID NOT NULL,
  "term_code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "billing_period" "billing_period" NOT NULL DEFAULT 'CUSTOM',
  "duration_days" INTEGER,
  "included_visits" INTEGER,
  "price_egp" DECIMAL(10, 2),
  "promo_price_egp" DECIMAL(10, 2),
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "is_demo" BOOLEAN NOT NULL DEFAULT false,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "membership_plan_terms_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uniq_plan_term_code" UNIQUE ("plan_id", "term_code"),
  CONSTRAINT "chk_term_duration_positive" CHECK ("duration_days" IS NULL OR "duration_days" > 0),
  CONSTRAINT "chk_term_visits_positive" CHECK ("included_visits" IS NULL OR "included_visits" > 0),
  CONSTRAINT "chk_term_price_non_negative" CHECK ("price_egp" IS NULL OR "price_egp" >= 0),
  CONSTRAINT "chk_term_promo_price_non_negative" CHECK ("promo_price_egp" IS NULL OR "promo_price_egp" >= 0),
  CONSTRAINT "membership_plan_terms_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "idx_plan_terms_plan_sort" ON "membership_plan_terms"("plan_id", "sort_order");

CREATE TABLE "plan_entitlements" (
  "plan_id" UUID NOT NULL,
  "benefit_id" UUID NOT NULL,
  "is_included" BOOLEAN NOT NULL DEFAULT true,
  "value_label" TEXT,
  "quota_per_month" INTEGER,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "plan_entitlements_pkey" PRIMARY KEY ("plan_id", "benefit_id"),
  CONSTRAINT "plan_entitlements_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "plan_entitlements_benefit_id_fkey"
    FOREIGN KEY ("benefit_id") REFERENCES "benefits"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "idx_plan_entitlements_benefit_id" ON "plan_entitlements"("benefit_id");

CREATE TABLE "addon_catalog" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "price_egp" DECIMAL(10, 2) NOT NULL,
  "per_label" TEXT NOT NULL,
  "requires_amenity" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "is_demo" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "addon_catalog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "addon_catalog_code_key" UNIQUE ("code"),
  CONSTRAINT "chk_addon_price_non_negative" CHECK ("price_egp" >= 0)
);

CREATE TABLE "promotions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'seasonal',
  "title" TEXT NOT NULL,
  "badge" TEXT NOT NULL DEFAULT '',
  "summary" TEXT NOT NULL DEFAULT '',
  "terms" TEXT NOT NULL DEFAULT '',
  "discount_label" TEXT NOT NULL DEFAULT '',
  "scope" "promotion_scope" NOT NULL DEFAULT 'MEMBERSHIP',
  "discount_type" "discount_type" NOT NULL,
  "discount_value" DECIMAL(10, 2) NOT NULL,
  "min_purchase_egp" DECIMAL(10, 2),
  "max_discount_egp" DECIMAL(10, 2),
  "applicable_plan_types" "plan_type"[] NOT NULL DEFAULT ARRAY['TIME_BASED'::"plan_type"],
  "applicable_plan_codes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "max_redemptions" INTEGER,
  "redemptions_count" INTEGER NOT NULL DEFAULT 0,
  "starts_at" TIMESTAMPTZ(6) NOT NULL,
  "ends_at" TIMESTAMPTZ(6) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "is_demo" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "promotions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "promotions_code_key" UNIQUE ("code"),
  CONSTRAINT "chk_promo_discount_non_negative" CHECK ("discount_value" >= 0),
  CONSTRAINT "chk_promo_redemptions_non_negative" CHECK ("redemptions_count" >= 0),
  CONSTRAINT "chk_promo_valid_window" CHECK ("ends_at" > "starts_at")
);
CREATE INDEX "idx_promotions_active_window" ON "promotions"("is_active", "starts_at", "ends_at");

-- 3. Subscriptions, Add-Ons & Immutable History
CREATE TABLE "subscriptions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "plan_id" UUID NOT NULL,
  "plan_term_id" UUID NOT NULL,
  "plan_type" "plan_type" NOT NULL,
  "home_branch_id" UUID NOT NULL,
  "allowed_branch_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  "status" "subscription_status" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "starts_at" TIMESTAMPTZ(6),
  "ends_at" TIMESTAMPTZ(6),
  "activated_at" TIMESTAMPTZ(6),
  "price_paid_egp" DECIMAL(10, 2) NOT NULL,
  "credit_applied_egp" DECIMAL(10, 2) NOT NULL DEFAULT 0,
  "promo_code_applied" TEXT,
  "auto_renew" BOOLEAN NOT NULL DEFAULT false,
  "previous_subscription_id" UUID,
  "plan_snapshot_json" JSONB NOT NULL,
  "suspended_at" TIMESTAMPTZ(6),
  "suspended_reason" TEXT,
  "cancelled_at" TIMESTAMPTZ(6),
  "refunded_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_sub_price_non_negative" CHECK ("price_paid_egp" >= 0),
  CONSTRAINT "chk_sub_credit_non_negative" CHECK ("credit_applied_egp" >= 0),
  CONSTRAINT "subscriptions_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "subscriptions_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "subscriptions_plan_term_id_fkey"
    FOREIGN KEY ("plan_term_id") REFERENCES "membership_plan_terms"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "subscriptions_home_branch_id_fkey"
    FOREIGN KEY ("home_branch_id") REFERENCES "branches"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "subscriptions_previous_subscription_id_fkey"
    FOREIGN KEY ("previous_subscription_id") REFERENCES "subscriptions"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_subscriptions_member_status" ON "subscriptions"("member_id", "status");
CREATE INDEX "idx_subscriptions_home_branch" ON "subscriptions"("home_branch_id");
CREATE INDEX "idx_subscriptions_plan_id" ON "subscriptions"("plan_id");
CREATE INDEX "idx_subscriptions_ends_active" ON "subscriptions"("ends_at") WHERE "status" = 'ACTIVE';
CREATE INDEX "idx_subscriptions_starts_scheduled" ON "subscriptions"("starts_at") WHERE "status" = 'SCHEDULED';
CREATE UNIQUE INDEX "uniq_active_time_subscription_per_member"
  ON "subscriptions"("member_id")
  WHERE "status" = 'ACTIVE' AND "plan_type" = 'TIME_BASED';

CREATE TABLE "member_addons" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "addon_id" UUID,
  "addon_code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "price_egp" DECIMAL(10, 2) NOT NULL,
  "status" "addon_status" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "expires_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "member_addons_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_member_addon_qty_pos" CHECK ("quantity" > 0),
  CONSTRAINT "chk_member_addon_price_non_neg" CHECK ("price_egp" >= 0),
  CONSTRAINT "member_addons_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "member_addons_branch_id_fkey"
    FOREIGN KEY ("branch_id") REFERENCES "branches"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "member_addons_addon_id_fkey"
    FOREIGN KEY ("addon_id") REFERENCES "addon_catalog"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_member_addons_member_id" ON "member_addons"("member_id");
CREATE INDEX "idx_member_addons_branch_id" ON "member_addons"("branch_id");

CREATE TABLE "subscription_history" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "subscription_id" UUID NOT NULL,
  "from_status" "subscription_status",
  "to_status" "subscription_status" NOT NULL,
  "change_type" TEXT NOT NULL,
  "actor_id" TEXT,
  "reason" TEXT,
  "metadata_json" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "subscription_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "subscription_history_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_sub_history_sub_created" ON "subscription_history"("subscription_id", "created_at");

-- 4. Visit Balances & Immutable Visit Ledger (strictly separate from PT sessions)
CREATE TABLE "visit_balances" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "subscription_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "visits_total" INTEGER NOT NULL,
  "visits_remaining" INTEGER NOT NULL,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "visit_balances_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "visit_balances_subscription_id_key" UNIQUE ("subscription_id"),
  CONSTRAINT "chk_visit_total_non_neg" CHECK ("visits_total" >= 0),
  CONSTRAINT "chk_visit_remaining_non_neg" CHECK ("visits_remaining" >= 0),
  CONSTRAINT "visit_balances_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_balances_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_visit_balances_member_id" ON "visit_balances"("member_id");

CREATE TABLE "visit_ledger" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "visit_balance_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "subscription_id" UUID NOT NULL,
  "entry_type" "visit_ledger_entry_type" NOT NULL,
  "delta" INTEGER NOT NULL,
  "balance_after" INTEGER NOT NULL,
  "attendance_id" UUID,
  "actor_staff_id" UUID,
  "idempotency_key" TEXT,
  "reason" TEXT NOT NULL DEFAULT '',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "visit_ledger_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "visit_ledger_idempotency_key_key" UNIQUE ("idempotency_key"),
  CONSTRAINT "chk_visit_ledger_balance_non_neg" CHECK ("balance_after" >= 0),
  CONSTRAINT "visit_ledger_visit_balance_id_fkey"
    FOREIGN KEY ("visit_balance_id") REFERENCES "visit_balances"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_ledger_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_ledger_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_ledger_actor_staff_id_fkey"
    FOREIGN KEY ("actor_staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_visit_ledger_sub_created" ON "visit_ledger"("subscription_id", "created_at");
CREATE INDEX "idx_visit_ledger_member_id" ON "visit_ledger"("member_id");
CREATE UNIQUE INDEX "uniq_checkin_debit_per_attendance"
  ON "visit_ledger"("attendance_id")
  WHERE "entry_type" = 'CHECKIN_DEBIT' AND "attendance_id" IS NOT NULL;

-- 5. Payments with Exclusive-Arc FK Integrity (Correction D)
CREATE TABLE "payment_transactions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "reference" TEXT NOT NULL,
  "purpose" "payment_purpose" NOT NULL,
  "subscription_id" UUID,
  "pt_package_id" UUID,
  "order_id" UUID,
  "addon_purchase_id" UUID,
  "member_id" UUID,
  "branch_id" UUID NOT NULL,
  "provider" "payment_provider" NOT NULL,
  "method" "payment_method" NOT NULL,
  "amount_egp" DECIMAL(10, 2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "status" "payment_status" NOT NULL DEFAULT 'PENDING',
  "is_simulated" BOOLEAN NOT NULL DEFAULT false,
  "checkout_token_hash" TEXT,
  "receipt_storage_path" TEXT,
  "verified_by_staff_id" UUID,
  "verified_at" TIMESTAMPTZ(6),
  "paid_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_transactions_reference_key" UNIQUE ("reference"),
  CONSTRAINT "chk_payment_amount_non_neg" CHECK ("amount_egp" >= 0),
  CONSTRAINT "chk_payment_exclusive_arc" CHECK (
    (
      ("subscription_id" IS NOT NULL)::int +
      ("pt_package_id" IS NOT NULL)::int +
      ("order_id" IS NOT NULL)::int +
      ("addon_purchase_id" IS NOT NULL)::int
    ) = 1
    AND (
      ("purpose" = 'MEMBERSHIP' AND "subscription_id" IS NOT NULL) OR
      ("purpose" = 'PT_PACKAGE' AND "pt_package_id" IS NOT NULL) OR
      ("purpose" IN ('STORE_ORDER', 'POS_SALE') AND "order_id" IS NOT NULL) OR
      ("purpose" = 'ADDON' AND "addon_purchase_id" IS NOT NULL)
    )
  ),
  CONSTRAINT "payment_transactions_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payment_transactions_addon_purchase_id_fkey"
    FOREIGN KEY ("addon_purchase_id") REFERENCES "member_addons"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payment_transactions_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "payment_transactions_branch_id_fkey"
    FOREIGN KEY ("branch_id") REFERENCES "branches"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payment_transactions_verified_by_staff_id_fkey"
    FOREIGN KEY ("verified_by_staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_payments_subscription_id" ON "payment_transactions"("subscription_id");
CREATE INDEX "idx_payments_member_id" ON "payment_transactions"("member_id");
CREATE INDEX "idx_payments_branch_id" ON "payment_transactions"("branch_id");
CREATE INDEX "idx_payments_pending_verify"
  ON "payment_transactions"("created_at")
  WHERE "status" = 'PENDING_VERIFICATION';

CREATE TABLE "payment_attempts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "payment_id" UUID NOT NULL,
  "provider_checkout_id" TEXT,
  "checkout_url" TEXT,
  "status" TEXT NOT NULL,
  "failure_reason" TEXT,
  "raw_metadata_json" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "payment_attempts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_attempts_payment_id_fkey"
    FOREIGN KEY ("payment_id") REFERENCES "payment_transactions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_payment_attempts_payment_id" ON "payment_attempts"("payment_id");

CREATE TABLE "webhook_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "provider" "payment_provider" NOT NULL,
  "provider_event_id" TEXT NOT NULL,
  "payment_id" UUID,
  "signature_valid" BOOLEAN NOT NULL,
  "payload_json" JSONB NOT NULL,
  "processed_at" TIMESTAMPTZ(6),
  "processing_error" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uniq_webhook_provider_event" UNIQUE ("provider", "provider_event_id"),
  CONSTRAINT "webhook_events_payment_id_fkey"
    FOREIGN KEY ("payment_id") REFERENCES "payment_transactions"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_webhook_events_payment_id" ON "webhook_events"("payment_id");

CREATE TABLE "refunds" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "payment_id" UUID NOT NULL,
  "amount_egp" DECIMAL(10, 2) NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "refund_status" NOT NULL DEFAULT 'REQUESTED',
  "provider_refund_id" TEXT,
  "initiated_by_staff_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "refunds_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_refund_amount_positive" CHECK ("amount_egp" > 0),
  CONSTRAINT "refunds_payment_id_fkey"
    FOREIGN KEY ("payment_id") REFERENCES "payment_transactions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "refunds_initiated_by_staff_id_fkey"
    FOREIGN KEY ("initiated_by_staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_refunds_payment_id" ON "refunds"("payment_id");

-- 6. Append-Only Triggers (SET search_path = '' for Supabase Security Advisor compliance)
CREATE OR REPLACE FUNCTION "public"."prevent_subscription_history_mutation"()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'subscription_history is append-only and cannot be modified or deleted';
END;
$$;

CREATE TRIGGER "trg_subscription_history_append_only"
BEFORE UPDATE OR DELETE ON "public"."subscription_history"
FOR EACH ROW EXECUTE FUNCTION "public"."prevent_subscription_history_mutation"();

CREATE OR REPLACE FUNCTION "public"."prevent_visit_ledger_mutation"()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'visit_ledger is append-only and cannot be modified or deleted';
END;
$$;

CREATE TRIGGER "trg_visit_ledger_append_only"
BEFORE UPDATE OR DELETE ON "public"."visit_ledger"
FOR EACH ROW EXECUTE FUNCTION "public"."prevent_visit_ledger_mutation"();

-- 7. Revoke default privileges from PUBLIC / anon / authenticated on all 15 new tables
REVOKE ALL PRIVILEGES ON TABLE
  "public"."benefits",
  "public"."membership_plans",
  "public"."membership_plan_terms",
  "public"."plan_entitlements",
  "public"."addon_catalog",
  "public"."promotions",
  "public"."subscriptions",
  "public"."member_addons",
  "public"."subscription_history",
  "public"."visit_balances",
  "public"."visit_ledger",
  "public"."payment_transactions",
  "public"."payment_attempts",
  "public"."webhook_events",
  "public"."refunds"
FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL PRIVILEGES ON TABLE
      "public"."benefits",
      "public"."membership_plans",
      "public"."membership_plan_terms",
      "public"."plan_entitlements",
      "public"."addon_catalog",
      "public"."promotions",
      "public"."subscriptions",
      "public"."member_addons",
      "public"."subscription_history",
      "public"."visit_balances",
      "public"."visit_ledger",
      "public"."payment_transactions",
      "public"."payment_attempts",
      "public"."webhook_events",
      "public"."refunds"
    FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL PRIVILEGES ON TABLE
      "public"."benefits",
      "public"."membership_plans",
      "public"."membership_plan_terms",
      "public"."plan_entitlements",
      "public"."addon_catalog",
      "public"."promotions",
      "public"."subscriptions",
      "public"."member_addons",
      "public"."subscription_history",
      "public"."visit_balances",
      "public"."visit_ledger",
      "public"."payment_transactions",
      "public"."payment_attempts",
      "public"."webhook_events",
      "public"."refunds"
    FROM authenticated;
  END IF;
END
$$;

-- 8. Least-Privilege Explicit Grants to rally_api_role (NO hard DELETE on financial/ledger/subscription tables)
GRANT SELECT, INSERT, UPDATE ON TABLE
  "public"."benefits",
  "public"."membership_plans",
  "public"."membership_plan_terms",
  "public"."addon_catalog",
  "public"."promotions",
  "public"."subscriptions",
  "public"."member_addons",
  "public"."visit_balances",
  "public"."payment_transactions",
  "public"."payment_attempts",
  "public"."webhook_events",
  "public"."refunds"
TO rally_api_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."plan_entitlements" TO rally_api_role;

GRANT SELECT, INSERT ON TABLE
  "public"."subscription_history",
  "public"."visit_ledger"
TO rally_api_role;

-- 9. Enable Row Level Security (default-deny for anon/authenticated)
ALTER TABLE "public"."benefits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."membership_plans" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."membership_plan_terms" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."plan_entitlements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."addon_catalog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."promotions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."member_addons" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."subscription_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."visit_balances" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."visit_ledger" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."payment_transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."payment_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."webhook_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."refunds" ENABLE ROW LEVEL SECURITY;

-- 10. Explicit RLS Policies Scoped Strictly TO rally_api_role (41 new policies -> 60 total across 27 tables)
CREATE POLICY "rally_api_benefits_select" ON "public"."benefits" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_benefits_insert" ON "public"."benefits" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_benefits_update" ON "public"."benefits" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_membership_plans_select" ON "public"."membership_plans" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_membership_plans_insert" ON "public"."membership_plans" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_membership_plans_update" ON "public"."membership_plans" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_membership_plan_terms_select" ON "public"."membership_plan_terms" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_membership_plan_terms_insert" ON "public"."membership_plan_terms" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_membership_plan_terms_update" ON "public"."membership_plan_terms" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_plan_entitlements_all" ON "public"."plan_entitlements" FOR ALL TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_addon_catalog_select" ON "public"."addon_catalog" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_addon_catalog_insert" ON "public"."addon_catalog" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_addon_catalog_update" ON "public"."addon_catalog" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_promotions_select" ON "public"."promotions" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_promotions_insert" ON "public"."promotions" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_promotions_update" ON "public"."promotions" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_subscriptions_select" ON "public"."subscriptions" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_subscriptions_insert" ON "public"."subscriptions" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_subscriptions_update" ON "public"."subscriptions" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_member_addons_select" ON "public"."member_addons" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_member_addons_insert" ON "public"."member_addons" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_member_addons_update" ON "public"."member_addons" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_subscription_history_select" ON "public"."subscription_history" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_subscription_history_insert" ON "public"."subscription_history" FOR INSERT TO rally_api_role WITH CHECK (true);

CREATE POLICY "rally_api_visit_balances_select" ON "public"."visit_balances" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_visit_balances_insert" ON "public"."visit_balances" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_visit_balances_update" ON "public"."visit_balances" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_visit_ledger_select" ON "public"."visit_ledger" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_visit_ledger_insert" ON "public"."visit_ledger" FOR INSERT TO rally_api_role WITH CHECK (true);

CREATE POLICY "rally_api_payment_transactions_select" ON "public"."payment_transactions" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_payment_transactions_insert" ON "public"."payment_transactions" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_payment_transactions_update" ON "public"."payment_transactions" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_payment_attempts_select" ON "public"."payment_attempts" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_payment_attempts_insert" ON "public"."payment_attempts" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_payment_attempts_update" ON "public"."payment_attempts" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_webhook_events_select" ON "public"."webhook_events" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_webhook_events_insert" ON "public"."webhook_events" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_webhook_events_update" ON "public"."webhook_events" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_refunds_select" ON "public"."refunds" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_refunds_insert" ON "public"."refunds" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_refunds_update" ON "public"."refunds" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);
