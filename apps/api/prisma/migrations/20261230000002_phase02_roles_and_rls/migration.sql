-- RALLY Fitness Club — Phase 02 Least-Privilege Runtime Role & Default-Deny RLS
-- Correction E: Clearly separates privileged migration owner (DIRECT_URL),
-- restricted runtime role (rally_api_role, NOBYPASSRLS), and Supabase Data API
-- roles (anon / authenticated) which are denied by default.
--
-- Phase 02 grants/policies are tightened strictly to what Phase 02 endpoints &
-- middleware actually need. Later phases add write grants in their own migrations.

-- 1. Create restricted NOLOGIN group role (non-superuser-safe for hosted Supabase)
-- PostgreSQL defaults rolsuper/rolcreatedb/rolcreaterole/rolreplication/rolbypassrls to false.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rally_api_role') THEN
    CREATE ROLE rally_api_role NOLOGIN NOINHERIT;
  END IF;
END
$$;

-- 2. Revoke PUBLIC default table/function access on Phase 02 objects
REVOKE ALL PRIVILEGES ON TABLE
  "public"."branches",
  "public"."marketing_locations",
  "public"."roles",
  "public"."permissions",
  "public"."role_permissions",
  "public"."audit_logs",
  "public"."idempotency_keys",
  "public"."site_settings"
FROM PUBLIC;

REVOKE EXECUTE ON FUNCTION "public"."prevent_audit_log_mutation"() FROM PUBLIC;

-- 3. Explicitly revoke Supabase Data API roles if present (default-deny)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL PRIVILEGES ON TABLE
      "public"."branches",
      "public"."marketing_locations",
      "public"."roles",
      "public"."permissions",
      "public"."role_permissions",
      "public"."audit_logs",
      "public"."idempotency_keys",
      "public"."site_settings"
    FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL PRIVILEGES ON TABLE
      "public"."branches",
      "public"."marketing_locations",
      "public"."roles",
      "public"."permissions",
      "public"."role_permissions",
      "public"."audit_logs",
      "public"."idempotency_keys",
      "public"."site_settings"
    FROM authenticated;
  END IF;
END
$$;

-- 4. Minimal explicit Phase 02 grants for rally_api_role (NO DDL)
GRANT USAGE ON SCHEMA "public" TO rally_api_role;

-- Read-only catalog & public showcase tables in Phase 02
GRANT SELECT ON TABLE
  "public"."branches",
  "public"."marketing_locations",
  "public"."roles",
  "public"."permissions",
  "public"."role_permissions",
  "public"."site_settings"
TO rally_api_role;

-- Append-only audit logs (SELECT + INSERT only)
GRANT SELECT, INSERT ON TABLE "public"."audit_logs" TO rally_api_role;
GRANT EXECUTE ON FUNCTION "public"."prevent_audit_log_mutation"() TO rally_api_role;

-- Idempotency middleware requires full CRUD (claim, replay, update, expire/cleanup)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."idempotency_keys" TO rally_api_role;

-- 5. Enable Row Level Security on every Phase 02 table in public
-- With zero policies for anon/authenticated, PostgREST access is default-deny.
ALTER TABLE "public"."branches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."marketing_locations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."permissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."role_permissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."idempotency_keys" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."site_settings" ENABLE ROW LEVEL SECURITY;

-- 6. Intentional RLS policies scoped strictly TO rally_api_role matching exact Phase 02 CRUD
-- Express RBAC remains the mandatory primary authorization layer for user/staff requests.

CREATE POLICY "rally_api_branches_select"
  ON "public"."branches" FOR SELECT TO rally_api_role
  USING (true);

CREATE POLICY "rally_api_marketing_locations_select"
  ON "public"."marketing_locations" FOR SELECT TO rally_api_role
  USING (true);

CREATE POLICY "rally_api_roles_select"
  ON "public"."roles" FOR SELECT TO rally_api_role
  USING (true);

CREATE POLICY "rally_api_permissions_select"
  ON "public"."permissions" FOR SELECT TO rally_api_role
  USING (true);

CREATE POLICY "rally_api_role_permissions_select"
  ON "public"."role_permissions" FOR SELECT TO rally_api_role
  USING (true);

CREATE POLICY "rally_api_site_settings_select"
  ON "public"."site_settings" FOR SELECT TO rally_api_role
  USING (true);

-- audit_logs: append-only policies (NO UPDATE, NO DELETE policy)
CREATE POLICY "rally_api_audit_logs_select"
  ON "public"."audit_logs" FOR SELECT TO rally_api_role
  USING (true);

CREATE POLICY "rally_api_audit_logs_insert"
  ON "public"."audit_logs" FOR INSERT TO rally_api_role
  WITH CHECK (true);

-- idempotency_keys: full CRUD for middleware claim/replay/update/cleanup
CREATE POLICY "rally_api_idempotency_keys_all"
  ON "public"."idempotency_keys" FOR ALL TO rally_api_role
  USING (true) WITH CHECK (true);
