-- RALLY Fitness Club — Phase 03 Identity, Guest Profiles & Multi-Role RBAC
-- Corrections A & B:
--   - Separate member_profiles (PROVISIONAL vs VERIFIED, nullable auth_user_id)
--   - Multi-role staff_profiles <-> staff_roles <-> roles + staff_permission_overrides (DENY wins)
--   - Default-deny RLS on all 4 new public tables; minimal explicit grants to rally_api_role

CREATE TYPE "identity_status" AS ENUM ('PROVISIONAL', 'VERIFIED');
CREATE TYPE "member_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');
CREATE TYPE "staff_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'OFFBOARDED');
CREATE TYPE "training_mode" AS ENUM ('INDEPENDENT', 'WITH_TRAINER');
CREATE TYPE "override_effect" AS ENUM ('ALLOW', 'DENY');

-- 1. Member Profiles (decoupled from auth.users for safe guest checkout -> verified linking)
CREATE TABLE "member_profiles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_number" TEXT NOT NULL,
  "auth_user_id" UUID,
  "identity_status" "identity_status" NOT NULL DEFAULT 'PROVISIONAL',
  "email_normalized" TEXT NOT NULL,
  "email_verified_at" TIMESTAMPTZ(6),
  "phone_normalized" TEXT,
  "full_name" TEXT NOT NULL,
  "avatar_url" TEXT,
  "home_branch_id" UUID,
  "training_mode" "training_mode" NOT NULL DEFAULT 'INDEPENDENT',
  "date_of_birth" DATE,
  "emergency_contact" TEXT,
  "status" "member_status" NOT NULL DEFAULT 'ACTIVE',
  "marketing_consent" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "member_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "member_profiles_member_number_key" UNIQUE ("member_number"),
  CONSTRAINT "member_profiles_auth_user_id_key" UNIQUE ("auth_user_id"),
  CONSTRAINT "member_profiles_email_normalized_key" UNIQUE ("email_normalized"),
  CONSTRAINT "member_profiles_phone_normalized_key" UNIQUE ("phone_normalized"),
  CONSTRAINT "member_profiles_home_branch_id_fkey"
    FOREIGN KEY ("home_branch_id") REFERENCES "branches"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_member_profiles_home_branch_id" ON "member_profiles"("home_branch_id");
CREATE INDEX "idx_member_profiles_identity_status" ON "member_profiles"("identity_status");
CREATE INDEX "idx_member_profiles_status" ON "member_profiles"("status");

-- 2. Staff Profiles (no single role_id column — roles live in staff_roles)
CREATE TABLE "staff_profiles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "auth_user_id" UUID NOT NULL,
  "email_normalized" TEXT NOT NULL,
  "full_name" TEXT NOT NULL,
  "phone" TEXT,
  "default_branch_id" UUID,
  "status" "staff_status" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "staff_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "staff_profiles_auth_user_id_key" UNIQUE ("auth_user_id"),
  CONSTRAINT "staff_profiles_email_normalized_key" UNIQUE ("email_normalized"),
  CONSTRAINT "staff_profiles_default_branch_id_fkey"
    FOREIGN KEY ("default_branch_id") REFERENCES "branches"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_staff_profiles_default_branch_id" ON "staff_profiles"("default_branch_id");
CREATE INDEX "idx_staff_profiles_status" ON "staff_profiles"("status");

-- 3. Staff Roles (M2M — supports combined responsibilities e.g. RECEPTIONIST + STORE_EMPLOYEE)
CREATE TABLE "staff_roles" (
  "staff_id" UUID NOT NULL,
  "role_id" UUID NOT NULL,
  "assigned_by_staff_id" UUID,
  "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "staff_roles_pkey" PRIMARY KEY ("staff_id", "role_id"),
  CONSTRAINT "staff_roles_staff_id_fkey"
    FOREIGN KEY ("staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "staff_roles_role_id_fkey"
    FOREIGN KEY ("role_id") REFERENCES "roles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "staff_roles_assigned_by_staff_id_fkey"
    FOREIGN KEY ("assigned_by_staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_staff_roles_role_id" ON "staff_roles"("role_id");
CREATE INDEX "idx_staff_roles_assigned_by" ON "staff_roles"("assigned_by_staff_id");

-- 4. Staff Permission Overrides (ALLOW / DENY — DENY ALWAYS WINS)
CREATE TABLE "staff_permission_overrides" (
  "staff_id" UUID NOT NULL,
  "permission_id" UUID NOT NULL,
  "effect" "override_effect" NOT NULL,
  "reason" TEXT NOT NULL DEFAULT '',
  "updated_by_staff_id" UUID,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "staff_permission_overrides_pkey" PRIMARY KEY ("staff_id", "permission_id"),
  CONSTRAINT "staff_permission_overrides_staff_id_fkey"
    FOREIGN KEY ("staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "staff_permission_overrides_permission_id_fkey"
    FOREIGN KEY ("permission_id") REFERENCES "permissions"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "staff_permission_overrides_updated_by_staff_id_fkey"
    FOREIGN KEY ("updated_by_staff_id") REFERENCES "staff_profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_staff_permission_overrides_permission_id" ON "staff_permission_overrides"("permission_id");
CREATE INDEX "idx_staff_permission_overrides_updated_by" ON "staff_permission_overrides"("updated_by_staff_id");

-- 5. Revoke default privileges from PUBLIC / anon / authenticated
REVOKE ALL PRIVILEGES ON TABLE
  "public"."member_profiles",
  "public"."staff_profiles",
  "public"."staff_roles",
  "public"."staff_permission_overrides"
FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL PRIVILEGES ON TABLE
      "public"."member_profiles",
      "public"."staff_profiles",
      "public"."staff_roles",
      "public"."staff_permission_overrides"
    FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL PRIVILEGES ON TABLE
      "public"."member_profiles",
      "public"."staff_profiles",
      "public"."staff_roles",
      "public"."staff_permission_overrides"
    FROM authenticated;
  END IF;
END
$$;

-- 6. Minimal explicit grants for rally_api_role (no hard DELETE on member_profiles / staff_profiles)
GRANT SELECT, INSERT, UPDATE ON TABLE
  "public"."member_profiles",
  "public"."staff_profiles"
TO rally_api_role;

GRANT SELECT, INSERT, DELETE ON TABLE "public"."staff_roles" TO rally_api_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."staff_permission_overrides" TO rally_api_role;

-- 7. Enable Row Level Security (default-deny for anon/authenticated)
ALTER TABLE "public"."member_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."staff_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."staff_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."staff_permission_overrides" ENABLE ROW LEVEL SECURITY;

-- 8. Explicit RLS policies scoped strictly TO rally_api_role matching exact CRUD grants
CREATE POLICY "rally_api_member_profiles_select"
  ON "public"."member_profiles" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_member_profiles_insert"
  ON "public"."member_profiles" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_member_profiles_update"
  ON "public"."member_profiles" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_staff_profiles_select"
  ON "public"."staff_profiles" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_staff_profiles_insert"
  ON "public"."staff_profiles" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_staff_profiles_update"
  ON "public"."staff_profiles" FOR UPDATE TO rally_api_role USING (true) WITH CHECK (true);

CREATE POLICY "rally_api_staff_roles_select"
  ON "public"."staff_roles" FOR SELECT TO rally_api_role USING (true);
CREATE POLICY "rally_api_staff_roles_insert"
  ON "public"."staff_roles" FOR INSERT TO rally_api_role WITH CHECK (true);
CREATE POLICY "rally_api_staff_roles_delete"
  ON "public"."staff_roles" FOR DELETE TO rally_api_role USING (true);

CREATE POLICY "rally_api_staff_permission_overrides_all"
  ON "public"."staff_permission_overrides" FOR ALL TO rally_api_role
  USING (true) WITH CHECK (true);
