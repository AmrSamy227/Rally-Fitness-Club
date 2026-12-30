-- RALLY Fitness Club — Phase 06 Corrective Migration
-- Aligns pt_session_ledger.actor_staff_id FK with ON DELETE RESTRICT so staff deletion
-- cannot attempt an implicit UPDATE (SET NULL) against the append-only ledger trigger.

ALTER TABLE "public"."pt_session_ledger"
  DROP CONSTRAINT IF EXISTS "pt_session_ledger_actor_staff_id_fkey",
  ADD CONSTRAINT "pt_session_ledger_actor_staff_id_fkey"
    FOREIGN KEY ("actor_staff_id")
    REFERENCES "public"."staff_profiles"("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE;
