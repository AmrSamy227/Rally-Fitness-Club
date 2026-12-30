-- RALLY Fitness Club — Phase 06 Trainers & Personal Training Management
-- Adds trainer_profiles, trainer_availability, trainer_availability_exceptions,
-- trainer_assignments, pt_plans, member_pt_packages, pt_sessions, pt_session_ledger.
-- Links payment_transactions.pt_package_id -> member_pt_packages(id).
-- Enforces partial unique PRIMARY trainer assignment, sessions_remaining >= 0,
-- append-only trigger on pt_session_ledger (SET search_path = '', SECURITY INVOKER),
-- least-privilege rally_api_role grants, and default-deny RLS on all 8 new tables (39 total public app tables).

-- 1. Enums
CREATE TYPE "trainer_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'INACTIVE');
CREATE TYPE "assignment_type" AS ENUM ('PRIMARY', 'SECONDARY');
CREATE TYPE "pt_package_status" AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'EXHAUSTED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "pt_session_status" AS ENUM (
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED_FREE',
  'CANCELLED_LATE',
  'NO_SHOW',
  'REJECTED'
);
CREATE TYPE "pt_ledger_entry_type" AS ENUM (
  'ALLOCATION',
  'SESSION_COMPLETED',
  'LATE_CANCEL_DEBIT',
  'NO_SHOW_DEBIT',
  'ADMIN_ADJUSTMENT',
  'REVERSAL'
);

-- 2. Tables
CREATE TABLE "trainer_profiles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "staff_id" UUID,
  "slug" TEXT NOT NULL,
  "display_name" TEXT NOT NULL,
  "focus" TEXT NOT NULL,
  "bio" TEXT NOT NULL DEFAULT '',
  "specialties" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "qualifications" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "experience_years" INTEGER NOT NULL DEFAULT 0,
  "photo_url" TEXT,
  "primary_branch_id" UUID,
  "assigned_branch_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  "status" "trainer_status" NOT NULL DEFAULT 'ACTIVE',
  "is_bookable" BOOLEAN NOT NULL DEFAULT true,
  "is_public" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "internal_notes" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "trainer_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trainer_profiles_staff_id_key" UNIQUE ("staff_id"),
  CONSTRAINT "trainer_profiles_slug_key" UNIQUE ("slug"),
  CONSTRAINT "trainer_profiles_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "trainer_profiles_primary_branch_id_fkey" FOREIGN KEY ("primary_branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_trainer_profiles_public_sort" ON "trainer_profiles"("status", "is_public", "sort_order");

CREATE TABLE "trainer_availability" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "trainer_id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "day_of_week" INTEGER NOT NULL,
  "start_time" TEXT NOT NULL,
  "end_time" TEXT NOT NULL,
  "break_start" TEXT,
  "break_end" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "trainer_availability_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_trainer_availability_dow" CHECK ("day_of_week" >= 0 AND "day_of_week" <= 6),
  CONSTRAINT "trainer_availability_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "trainer_availability_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_trainer_availability_lookup" ON "trainer_availability"("trainer_id", "branch_id", "day_of_week");

CREATE TABLE "trainer_availability_exceptions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "trainer_id" UUID NOT NULL,
  "branch_id" UUID,
  "exception_date" TEXT NOT NULL,
  "is_day_off" BOOLEAN NOT NULL DEFAULT true,
  "start_time" TEXT,
  "end_time" TEXT,
  "reason" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "trainer_availability_exceptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trainer_availability_exceptions_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "trainer_availability_exceptions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_trainer_exceptions_date" ON "trainer_availability_exceptions"("trainer_id", "exception_date");

CREATE TABLE "trainer_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "trainer_id" UUID NOT NULL,
  "assignment_type" "assignment_type" NOT NULL DEFAULT 'PRIMARY',
  "branch_id" UUID,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(6),
  "ended_reason" TEXT,
  "assigned_by_staff_id" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "trainer_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "trainer_assignments_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "trainer_assignments_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "trainer_assignments_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "trainer_assignments_assigned_by_staff_id_fkey" FOREIGN KEY ("assigned_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_trainer_assignments_member_active" ON "trainer_assignments"("member_id", "is_active");
CREATE INDEX "idx_trainer_assignments_trainer_active" ON "trainer_assignments"("trainer_id", "is_active");
CREATE UNIQUE INDEX "uniq_active_primary_trainer_per_member"
  ON "trainer_assignments"("member_id")
  WHERE "is_active" = true AND "assignment_type" = 'PRIMARY';

CREATE TABLE "pt_plans" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "sessions_included" INTEGER NOT NULL,
  "validity_days" INTEGER NOT NULL,
  "price_egp" DECIMAL(10, 2),
  "allowed_branch_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  "eligible_specialties" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "catalog_status" "catalog_status" NOT NULL DEFAULT 'DRAFT',
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "is_demo" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "pt_plans_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "pt_plans_code_key" UNIQUE ("code"),
  CONSTRAINT "chk_pt_plans_positive" CHECK ("sessions_included" > 0 AND "validity_days" > 0)
);
CREATE INDEX "idx_pt_plans_public_sort" ON "pt_plans"("is_active", "is_public", "sort_order");

CREATE TABLE "member_pt_packages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "pt_plan_id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "assigned_trainer_id" UUID,
  "sessions_total" INTEGER NOT NULL,
  "sessions_used" INTEGER NOT NULL DEFAULT 0,
  "sessions_remaining" INTEGER NOT NULL,
  "starts_at" TIMESTAMPTZ(6),
  "expires_at" TIMESTAMPTZ(6),
  "status" "pt_package_status" NOT NULL DEFAULT 'ACTIVE',
  "plan_snapshot_json" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "member_pt_packages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_pt_package_sessions_non_negative" CHECK ("sessions_remaining" >= 0 AND "sessions_used" >= 0),
  CONSTRAINT "member_pt_packages_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "member_pt_packages_pt_plan_id_fkey" FOREIGN KEY ("pt_plan_id") REFERENCES "pt_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "member_pt_packages_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "member_pt_packages_assigned_trainer_id_fkey" FOREIGN KEY ("assigned_trainer_id") REFERENCES "trainer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_member_pt_packages_member_status" ON "member_pt_packages"("member_id", "status");

CREATE TABLE "pt_sessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "pt_package_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "trainer_id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "scheduled_start" TIMESTAMPTZ(6) NOT NULL,
  "scheduled_end" TIMESTAMPTZ(6) NOT NULL,
  "status" "pt_session_status" NOT NULL DEFAULT 'CONFIRMED',
  "completed_at" TIMESTAMPTZ(6),
  "cancelled_at" TIMESTAMPTZ(6),
  "cancellation_reason" TEXT,
  "reschedule_count" INTEGER NOT NULL DEFAULT 0,
  "session_notes" TEXT,
  "progress_notes" TEXT,
  "checked_in_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "pt_sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_pt_session_window" CHECK ("scheduled_end" > "scheduled_start"),
  CONSTRAINT "pt_sessions_pt_package_id_fkey" FOREIGN KEY ("pt_package_id") REFERENCES "member_pt_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "pt_sessions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "pt_sessions_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "pt_sessions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_pt_sessions_trainer_window" ON "pt_sessions"("trainer_id", "scheduled_start", "scheduled_end");
CREATE INDEX "idx_pt_sessions_member_window" ON "pt_sessions"("member_id", "scheduled_start", "scheduled_end");
CREATE INDEX "idx_pt_sessions_branch_start" ON "pt_sessions"("branch_id", "scheduled_start");

CREATE TABLE "pt_session_ledger" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "pt_package_id" UUID NOT NULL,
  "pt_session_id" UUID,
  "entry_type" "pt_ledger_entry_type" NOT NULL,
  "delta" INTEGER NOT NULL,
  "balance_after" INTEGER NOT NULL,
  "actor_staff_id" UUID,
  "idempotency_key" TEXT,
  "reason" TEXT NOT NULL DEFAULT '',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "pt_session_ledger_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "pt_session_ledger_idempotency_key_key" UNIQUE ("idempotency_key"),
  CONSTRAINT "pt_session_ledger_pt_package_id_fkey" FOREIGN KEY ("pt_package_id") REFERENCES "member_pt_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "pt_session_ledger_pt_session_id_fkey" FOREIGN KEY ("pt_session_id") REFERENCES "pt_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "pt_session_ledger_actor_staff_id_fkey" FOREIGN KEY ("actor_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_pt_ledger_package_created" ON "pt_session_ledger"("pt_package_id", "created_at");
CREATE UNIQUE INDEX "uniq_pt_ledger_session_debit"
  ON "pt_session_ledger"("pt_session_id")
  WHERE "pt_session_id" IS NOT NULL AND "entry_type" IN ('SESSION_COMPLETED', 'LATE_CANCEL_DEBIT', 'NO_SHOW_DEBIT');

-- 3. Complete PaymentTransaction -> MemberPtPackage FK
ALTER TABLE "public"."payment_transactions"
  ADD CONSTRAINT "payment_transactions_pt_package_id_fkey"
  FOREIGN KEY ("pt_package_id") REFERENCES "public"."member_pt_packages"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- 4. Append-Only Trigger on pt_session_ledger (SET search_path = '', SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.prevent_pt_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'pt_session_ledger is append-only; % is not permitted', TG_OP;
END;
$$;

CREATE TRIGGER trg_pt_session_ledger_no_update
  BEFORE UPDATE ON public.pt_session_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_pt_ledger_mutation();

CREATE TRIGGER trg_pt_session_ledger_no_delete
  BEFORE DELETE ON public.pt_session_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_pt_ledger_mutation();

-- 5. Least-Privilege Grants for rally_api_role
REVOKE ALL ON TABLE
  "public"."trainer_profiles",
  "public"."trainer_availability",
  "public"."trainer_availability_exceptions",
  "public"."trainer_assignments",
  "public"."pt_plans",
  "public"."member_pt_packages",
  "public"."pt_sessions",
  "public"."pt_session_ledger"
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  "public"."trainer_availability",
  "public"."trainer_availability_exceptions"
TO rally_api_role;

GRANT SELECT, INSERT, UPDATE ON TABLE
  "public"."trainer_profiles",
  "public"."trainer_assignments",
  "public"."pt_plans",
  "public"."member_pt_packages",
  "public"."pt_sessions"
TO rally_api_role;

GRANT SELECT, INSERT ON TABLE
  "public"."pt_session_ledger"
TO rally_api_role;

-- 6. Enable Row Level Security (default-deny for anon/authenticated)
ALTER TABLE "public"."trainer_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."trainer_availability" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."trainer_availability_exceptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."trainer_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."pt_plans" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."member_pt_packages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."pt_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."pt_session_ledger" ENABLE ROW LEVEL SECURITY;

-- 7. Explicit RLS Policies Scoped Strictly TO rally_api_role (21 new policies -> 92 total across 39 tables)
CREATE POLICY "rally_api_trainer_profiles_select" ON "public"."trainer_profiles" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_trainer_profiles_insert" ON "public"."trainer_profiles" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_trainer_profiles_update" ON "public"."trainer_profiles" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_trainer_availability_all" ON "public"."trainer_availability" FOR ALL TO rally_api_role USING (true) WITH CHECK (true);
CREATE POLICY "rally_api_trainer_exceptions_all" ON "public"."trainer_availability_exceptions" FOR ALL TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_trainer_assignments_select" ON "public"."trainer_assignments" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_trainer_assignments_insert" ON "public"."trainer_assignments" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_trainer_assignments_update" ON "public"."trainer_assignments" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_pt_plans_select" ON "public"."pt_plans" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_pt_plans_insert" ON "public"."pt_plans" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_pt_plans_update" ON "public"."pt_plans" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_member_pt_packages_select" ON "public"."member_pt_packages" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_member_pt_packages_insert" ON "public"."member_pt_packages" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_member_pt_packages_update" ON "public"."member_pt_packages" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_pt_sessions_select" ON "public"."pt_sessions" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_pt_sessions_insert" ON "public"."pt_sessions" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_pt_sessions_update" ON "public"."pt_sessions" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_pt_session_ledger_select" ON "public"."pt_session_ledger" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_pt_session_ledger_insert" ON "public"."pt_session_ledger" FOR INSERT TO rally_api_role WITH CHECK (true);
