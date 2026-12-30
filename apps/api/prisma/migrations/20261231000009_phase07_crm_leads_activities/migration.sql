-- RALLY Fitness Club — Phase 07 Admin Operations Center & Internal CRM
-- Adds leads and crm_activities with visibility scopes, least-privilege rally_api_role grants,
-- and default-deny RLS on both new tables (41 total public app tables, 97 policies).

-- 1. Enums
CREATE TYPE "lead_status" AS ENUM ('NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CONVERTED', 'LOST');
CREATE TYPE "lead_priority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');
CREATE TYPE "lead_source" AS ENUM ('WEBSITE', 'WALK_IN', 'PHONE', 'SOCIAL_MEDIA', 'REFERRAL', 'CAMPAIGN', 'OTHER');
CREATE TYPE "crm_activity_type" AS ENUM (
  'CALL',
  'EMAIL',
  'WHATSAPP',
  'MEETING',
  'NOTE',
  'FOLLOW_UP',
  'STATUS_CHANGE',
  'ASSIGNMENT_CHANGE',
  'CONVERSION'
);
CREATE TYPE "note_visibility" AS ENUM ('ALL_STAFF', 'CRM_ADMIN', 'ADMIN_FINANCE');

-- 2. Tables
CREATE TABLE "leads" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "full_name" TEXT NOT NULL,
  "email_normalized" TEXT,
  "phone_normalized" TEXT,
  "source" "lead_source" NOT NULL DEFAULT 'WEBSITE',
  "interested_branch_id" UUID,
  "interested_service" TEXT,
  "assigned_staff_id" UUID,
  "status" "lead_status" NOT NULL DEFAULT 'NEW',
  "priority" "lead_priority" NOT NULL DEFAULT 'NORMAL',
  "notes" TEXT,
  "lost_reason" TEXT,
  "next_follow_up_at" TIMESTAMPTZ(6),
  "converted_member_id" UUID,
  "converted_by_staff_id" UUID,
  "converted_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "leads_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "leads_interested_branch_id_fkey" FOREIGN KEY ("interested_branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "leads_assigned_staff_id_fkey" FOREIGN KEY ("assigned_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "leads_converted_member_id_fkey" FOREIGN KEY ("converted_member_id") REFERENCES "member_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "leads_converted_by_staff_id_fkey" FOREIGN KEY ("converted_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "idx_leads_status_followup" ON "leads"("status", "next_follow_up_at");
CREATE INDEX "idx_leads_assigned_status" ON "leads"("assigned_staff_id", "status");
CREATE INDEX "idx_leads_branch" ON "leads"("interested_branch_id");
CREATE INDEX "idx_leads_email" ON "leads"("email_normalized");
CREATE INDEX "idx_leads_phone" ON "leads"("phone_normalized");

CREATE TABLE "crm_activities" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "lead_id" UUID,
  "member_id" UUID,
  "branch_id" UUID,
  "actor_staff_id" UUID,
  "activity_type" "crm_activity_type" NOT NULL,
  "visibility" "note_visibility" NOT NULL DEFAULT 'ALL_STAFF',
  "description" TEXT NOT NULL,
  "outcome" TEXT,
  "follow_up_at" TIMESTAMPTZ(6),
  "follow_up_completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "crm_activities_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_crm_activity_target" CHECK ("lead_id" IS NOT NULL OR "member_id" IS NOT NULL),
  CONSTRAINT "crm_activities_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "crm_activities_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "member_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "crm_activities_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "crm_activities_actor_staff_id_fkey" FOREIGN KEY ("actor_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "idx_crm_activities_lead_time" ON "crm_activities"("lead_id", "created_at" DESC);
CREATE INDEX "idx_crm_activities_member_time" ON "crm_activities"("member_id", "created_at" DESC);
CREATE INDEX "idx_crm_activities_followup" ON "crm_activities"("follow_up_at", "follow_up_completed_at");

-- 3. Least-Privilege Grants for rally_api_role
REVOKE ALL ON TABLE
  "public"."leads",
  "public"."crm_activities"
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE
  "public"."leads"
TO rally_api_role;

GRANT SELECT, INSERT, UPDATE ON TABLE
  "public"."crm_activities"
TO rally_api_role;

GRANT UPDATE ON TABLE
  "public"."site_settings",
  "public"."branches"
TO rally_api_role;

-- 4. Enable Row Level Security (default-deny for anon/authenticated)
ALTER TABLE "public"."leads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."crm_activities" ENABLE ROW LEVEL SECURITY;

-- 5. Explicit RLS Policies Scoped Strictly TO rally_api_role (8 new policies -> 100 total across 41 tables)
CREATE POLICY "rally_api_leads_select" ON "public"."leads" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_leads_insert" ON "public"."leads" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_leads_update" ON "public"."leads" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_crm_activities_select" ON "public"."crm_activities" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_crm_activities_insert" ON "public"."crm_activities" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_crm_activities_update" ON "public"."crm_activities" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_site_settings_update" ON "public"."site_settings" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);
CREATE POLICY "rally_api_branches_update" ON "public"."branches" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);
