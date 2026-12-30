-- RALLY Fitness Club — Phase 02 Foundation Tables
-- Strictly limited to Organization (branches, marketing_locations),
-- RBAC catalog (roles, permissions, role_permissions), and Governance
-- (audit_logs, idempotency_keys, site_settings).

-- Note: gen_random_uuid() is built into core PostgreSQL 13+ (pg_catalog),
-- avoiding CREATE EXTENSION "pgcrypto" conflicts with Supabase's extensions schema.

-- Enums
CREATE TYPE "location_status" AS ENUM ('OPEN', 'COMING_SOON', 'PROPOSED');
CREATE TYPE "idempotency_status" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'FAILED');

-- 1. Operational Branches (D3)
CREATE TABLE "branches" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT,
  "hours_json" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "amenities_json" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "is_demo" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "branches_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "branches_code_key" UNIQUE ("code")
);

CREATE INDEX "idx_branches_is_active" ON "branches"("is_active");

-- 2. Public Marketing Locations (D3 — distinct from operational branches)
CREATE TABLE "marketing_locations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "region" TEXT NOT NULL,
  "display_address" TEXT NOT NULL,
  "lat" DECIMAL(9,6) NOT NULL,
  "lng" DECIMAL(9,6) NOT NULL,
  "location_status" "location_status" NOT NULL DEFAULT 'PROPOSED',
  "operational_branch_id" UUID,
  "hours_label" TEXT NOT NULL,
  "amenities_preview" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "image_url" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_public" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "marketing_locations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "marketing_locations_slug_key" UNIQUE ("slug"),
  CONSTRAINT "marketing_locations_operational_branch_id_key" UNIQUE ("operational_branch_id"),
  CONSTRAINT "marketing_locations_operational_branch_id_fkey"
    FOREIGN KEY ("operational_branch_id") REFERENCES "branches"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_marketing_locations_public_sort" ON "marketing_locations"("is_public", "sort_order");
CREATE INDEX "idx_marketing_locations_status" ON "marketing_locations"("location_status");
CREATE INDEX "idx_marketing_locations_region" ON "marketing_locations"("region");

-- 3. RBAC Catalog (Phase 02 definitions only; staff assignment is Phase 03)
CREATE TABLE "roles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "is_system" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "roles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "roles_key_key" UNIQUE ("key")
);

CREATE TABLE "permissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" TEXT NOT NULL,
  "domain" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "permissions_key_key" UNIQUE ("key")
);

CREATE INDEX "idx_permissions_domain" ON "permissions"("domain");

CREATE TABLE "role_permissions" (
  "role_id" UUID NOT NULL,
  "permission_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id", "permission_id"),
  CONSTRAINT "role_permissions_role_id_fkey"
    FOREIGN KEY ("role_id") REFERENCES "roles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "role_permissions_permission_id_fkey"
    FOREIGN KEY ("permission_id") REFERENCES "permissions"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "idx_role_permissions_permission_id" ON "role_permissions"("permission_id");

-- 4. Append-Only Audit Logs
CREATE TABLE "audit_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "actor_id" TEXT,
  "actor_role" TEXT,
  "action" TEXT NOT NULL,
  "entity_type" TEXT NOT NULL,
  "entity_id" TEXT NOT NULL,
  "branch_id" UUID,
  "request_id" TEXT,
  "reason" TEXT,
  "metadata_json" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_logs_branch_id_fkey"
    FOREIGN KEY ("branch_id") REFERENCES "branches"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_audit_logs_entity" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "idx_audit_logs_actor_created" ON "audit_logs"("actor_id", "created_at");
CREATE INDEX "idx_audit_logs_branch_id" ON "audit_logs"("branch_id");
CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs"("created_at");

-- Enforce append-only semantics on audit_logs (SECURITY INVOKER — never elevates privileges)
CREATE OR REPLACE FUNCTION "public"."prevent_audit_log_mutation"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only; % operations are forbidden', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER "trg_audit_logs_append_only"
  BEFORE UPDATE OR DELETE ON "public"."audit_logs"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."prevent_audit_log_mutation"();

-- 5. Idempotency Keys
CREATE TABLE "idempotency_keys" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "scope" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "request_hash" TEXT NOT NULL,
  "status" "idempotency_status" NOT NULL DEFAULT 'IN_PROGRESS',
  "response_status" INTEGER,
  "response_body_json" JSONB,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uniq_idempotency_scope_key" UNIQUE ("scope", "key")
);

CREATE INDEX "idx_idempotency_expires_at" ON "idempotency_keys"("expires_at");

-- 6. Editable Operational Defaults (D4)
CREATE TABLE "site_settings" (
  "key" TEXT NOT NULL,
  "value_json" JSONB NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "updated_by_actor_id" TEXT,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "site_settings_pkey" PRIMARY KEY ("key")
);
