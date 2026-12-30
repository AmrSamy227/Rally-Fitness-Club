-- RALLY Fitness Club — Phase 02 Security Hardening
-- 1. Pin empty search_path on public.prevent_audit_log_mutation() (Supabase lint 0011).
--    Still SECURITY INVOKER; body raises an exception without referencing any unqualified objects.
-- 2. Revoke default Supabase/PostgreSQL privileges on public._prisma_migrations from PUBLIC, anon, authenticated.

CREATE OR REPLACE FUNCTION "public"."prevent_audit_log_mutation"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'public.audit_logs is append-only; % operations are forbidden', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

REVOKE EXECUTE ON FUNCTION "public"."prevent_audit_log_mutation"() FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rally_api_role') THEN
    GRANT EXECUTE ON FUNCTION "public"."prevent_audit_log_mutation"() TO rally_api_role;
  END IF;

  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL PRIVILEGES ON TABLE "public"."_prisma_migrations" FROM PUBLIC;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      REVOKE ALL PRIVILEGES ON TABLE "public"."_prisma_migrations" FROM anon;
    END IF;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      REVOKE ALL PRIVILEGES ON TABLE "public"."_prisma_migrations" FROM authenticated;
    END IF;
  END IF;
END
$$;
