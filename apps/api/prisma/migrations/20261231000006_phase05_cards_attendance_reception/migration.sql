-- RALLY Fitness Club — Phase 05 Digital Cards, Reception & Attendance
-- Adds access_credentials, access_points, attendance_records, access_logs.
-- Enforces partial unique open attendance session, partial unique active credential,
-- partial unique CHECKIN_DEBIT per attendance_id in visit_ledger, append-only trigger on access_logs,
-- least-privilege rally_api_role grants, and default-deny RLS on all 4 new tables (31 total public app tables).

-- 1. Enums
CREATE TYPE "access_credential_status" AS ENUM ('ACTIVE', 'REVOKED', 'REPLACED');
CREATE TYPE "credential_type" AS ENUM ('QR', 'BARCODE', 'MANUAL');
CREATE TYPE "access_decision" AS ENUM ('GRANTED', 'ALREADY_CHECKED_IN', 'DENIED');

-- 2. Tables
CREATE TABLE "access_credentials" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "token_prefix" TEXT NOT NULL,
  "token_hash" TEXT NOT NULL,
  "token_encrypted" TEXT,
  "barcode_value" TEXT NOT NULL,
  "status" "access_credential_status" NOT NULL DEFAULT 'ACTIVE',
  "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revoked_at" TIMESTAMPTZ(6),
  "revoked_reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "access_credentials_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "access_credentials_token_hash_key" UNIQUE ("token_hash"),
  CONSTRAINT "access_credentials_barcode_value_key" UNIQUE ("barcode_value"),
  CONSTRAINT "access_credentials_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_access_credentials_member_status" ON "access_credentials"("member_id", "status");
CREATE INDEX "idx_access_credentials_token_prefix" ON "access_credentials"("token_prefix");
CREATE UNIQUE INDEX "uniq_active_credential_per_member" ON "access_credentials"("member_id") WHERE "status" = 'ACTIVE';

CREATE TABLE "access_points" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "branch_id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "required_entitlement_code" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "access_points_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uniq_access_points_branch_code" UNIQUE ("branch_id", "code"),
  CONSTRAINT "access_points_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_access_points_branch_active" ON "access_points"("branch_id", "is_active");

CREATE TABLE "attendance_records" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "subscription_id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "access_point_id" UUID NOT NULL,
  "credential_type" "credential_type" NOT NULL,
  "checked_in_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checked_out_at" TIMESTAMPTZ(6),
  "reception_staff_id" UUID,
  "is_corrected" BOOLEAN NOT NULL DEFAULT false,
  "correction_note" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "attendance_records_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "attendance_records_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "attendance_records_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "attendance_records_access_point_id_fkey" FOREIGN KEY ("access_point_id") REFERENCES "access_points"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "attendance_records_reception_staff_id_fkey" FOREIGN KEY ("reception_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_attendance_member_time" ON "attendance_records"("member_id", "checked_in_at" DESC);
CREATE INDEX "idx_attendance_branch_time" ON "attendance_records"("branch_id", "checked_in_at" DESC);
CREATE UNIQUE INDEX "uniq_open_attendance_per_member" ON "attendance_records"("member_id") WHERE "checked_out_at" IS NULL;

CREATE TABLE "access_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "branch_id" UUID NOT NULL,
  "access_point_id" UUID,
  "credential_id" UUID,
  "member_id" UUID,
  "raw_method" "credential_type" NOT NULL,
  "decision" "access_decision" NOT NULL,
  "denial_reason" TEXT,
  "reception_staff_id" UUID,
  "attendance_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "access_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "access_logs_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "access_logs_access_point_id_fkey" FOREIGN KEY ("access_point_id") REFERENCES "access_points"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "access_logs_credential_id_fkey" FOREIGN KEY ("credential_id") REFERENCES "access_credentials"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "access_logs_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "access_logs_reception_staff_id_fkey" FOREIGN KEY ("reception_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "access_logs_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "attendance_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_access_logs_branch_time" ON "access_logs"("branch_id", "created_at" DESC);
CREATE INDEX "idx_access_logs_member_time" ON "access_logs"("member_id", "created_at" DESC);

-- 3. Visit Ledger Unique Debit Guard per Attendance Session
CREATE UNIQUE INDEX "uniq_visit_ledger_checkin_debit_attendance"
  ON "public"."visit_ledger"("attendance_id")
  WHERE "entry_type" = 'CHECKIN_DEBIT' AND "attendance_id" IS NOT NULL;

-- 4. Append-Only Trigger on access_logs (SET search_path = '', SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.prevent_access_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'access_logs is append-only; % is not permitted', TG_OP;
END;
$$;

CREATE TRIGGER trg_access_logs_no_update
  BEFORE UPDATE ON public.access_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_access_log_mutation();

CREATE TRIGGER trg_access_logs_no_delete
  BEFORE DELETE ON public.access_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_access_log_mutation();

-- 5. Least-Privilege Grants for rally_api_role
REVOKE ALL ON TABLE
  "public"."access_credentials",
  "public"."access_points",
  "public"."attendance_records",
  "public"."access_logs"
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE
  "public"."access_credentials",
  "public"."access_points",
  "public"."attendance_records"
TO rally_api_role;

GRANT SELECT, INSERT ON TABLE
  "public"."access_logs"
TO rally_api_role;

-- 6. Enable Row Level Security (default-deny for anon/authenticated)
ALTER TABLE "public"."access_credentials" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."access_points" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."attendance_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."access_logs" ENABLE ROW LEVEL SECURITY;

-- 7. Explicit RLS Policies Scoped Strictly TO rally_api_role (11 new policies -> 71 total across 31 tables)
CREATE POLICY "rally_api_access_credentials_select" ON "public"."access_credentials" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_access_credentials_insert" ON "public"."access_credentials" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_access_credentials_update" ON "public"."access_credentials" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_access_points_select" ON "public"."access_points" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_access_points_insert" ON "public"."access_points" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_access_points_update" ON "public"."access_points" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_attendance_records_select" ON "public"."attendance_records" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_attendance_records_insert" ON "public"."attendance_records" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_attendance_records_update" ON "public"."attendance_records" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_access_logs_select" ON "public"."access_logs" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_access_logs_insert" ON "public"."access_logs" FOR INSERT TO rally_api_role WITH CHECK (true);
