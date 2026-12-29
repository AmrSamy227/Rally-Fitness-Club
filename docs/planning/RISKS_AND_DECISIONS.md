# RALLY Fitness Club — Risks, Assumptions & Locked Architecture Decisions

> **Status:** Decisions D1–D5 & Corrections A–E **LOCKED** (Phase 00 Final Review — 2026-12-30).  
> **Scope:** Single-gym modular platform (NOT multi-tenant SaaS).

---

## 1. Architecture Decision Log (Locked)

| Decision ID | Final Decision | Reason | Affected Modules | Implementation Implications |
| :--- | :--- | :--- | :--- | :--- |
| **D1** | **Next.js App Router (Incremental Migration)** | Stronger SEO for public website/plans/store, Server Components, built-in `<Image>` optimization, native Vercel deployment. | `apps/web`, all public routes, portals | Migrate existing Vite app route-by-route (no full rewrite). Preserve design, GSAP/Framer motion, Leaflet map, assets, and copy. Require visual parity checks before retiring Vite shell. |
| **D2** | **Single pnpm Workspace Monorepo** | Shares TypeScript DTOs, Zod schemas, enums, API contracts, and `PERMISSION_KEYS` atomically across frontend and backend. | Root workspace, `apps/web`, `apps/api`, `packages/shared` | Use `pnpm-workspace.yaml` and `tsconfig.base.json`; single PR updates schema + API + UI safely. |
| **D3** | **Separate Operational `branches` vs. Public `marketing_locations`** | Prevents proposed/future marketing locations from appearing as live operational branches with fake staff, subscriptions, or inventory. | `branches`, `marketing_locations`, Admin, Reception, Public `/locations`, Store, Orders | Operational entities carry `branch_id` FK -> `branches`. Seed **only 1 operational demo branch** (`RALLY Flagship — New Cairo`). Proposed Cairo/Alexandria sites live strictly in `marketing_locations` with nullable `operational_branch_id`. |
| **D4** | **Configurable Business Policies + Idempotent / Open-Session Check-In** | Avoids rigid hardcoded club rules and ensures legitimate re-entry after checkout is never blocked by an arbitrary timer. | `memberships`, `pt`, `access`, `attendance`, `site_settings` | Store defaults in `site_settings`. Separate upgrade formulas for time-based vs visit-based plans. Replace rigid timer cooldown with mandatory `Idempotency-Key`, open-session detection (`checked_out_at IS NULL`), DB unique debit guard, and configurable re-entry policy. |
| **D5** | **Payments: Mock + Manual Transfer + Reception POS First** | Enables full portfolio/demo testing without live merchant onboarding; keeps Egypt gateway choice flexible. | `payments`, `memberships`, `pt`, `orders`, `pos`, `reports` | Build provider-independent `PaymentProvider` interface; ship `MockSandboxProvider`, `ManualTransferProvider`, and `ReceptionPosProvider` first. Prepare `PaymobAdapter` & `KashierAdapter` stubs without assuming unapproved methods are enabled. Clearly label all simulated payments `DEMO SANDBOX`. |
| **A** | **Unified Guest Checkout & Verified Account Linking** | Eliminates ambiguity between checkout creation and activation while preventing account takeover via email matching. | `identity`, `members`, `memberships`, `payments`, `auth` | Distinct states: `PROVISIONAL` member record, `VERIFIED` member profile, and linked `auth.users` account. Unauthenticated checkout matching a verified email **never** auto-links or leaks data — requires login or verified email ownership. Invite links use Supabase Auth (never plaintext passwords). |
| **B** | **Multi-Role Staff (`staff_roles`) with `DENY`-Wins Overrides** | Real gym staff frequently hold combined responsibilities (e.g. Receptionist + POS, or Trainer + Class Lead). | `identity`, `staff`, `rbac`, `crm`, `admin` | Replace single `staff_profiles.role_id` with M2M `staff_roles`. Resolve permissions deterministically: union roles -> apply `ALLOW` -> apply `DENY` (`DENY` always wins) -> enforce endpoint scope. |
| **C** | **3-Level Trainer & PT Relationship Model** | A member's primary coach, package owner, and individual session coach are not always the same person. | `trainers`, `pt`, `members`, `trainer portal` | Separate `trainer_assignments` (`PRIMARY` \| `SECONDARY`, full history), `member_pt_packages.assigned_trainer_id` (nullable), and `pt_sessions.trainer_id` (required; allows substitutes without overwriting history). |
| **D** | **Exclusive-Arc FKs on `payment_transactions`** | Polymorphic UUID pairs lack database referential integrity; circular FKs complicate Prisma migrations. | `payments`, `subscriptions`, `pt`, `orders`, `addons` | Remove polymorphic `(reference_entity_type, reference_entity_id)` and circular FKs. Place explicit nullable FKs (`subscription_id`, `pt_package_id`, `order_id`, `addon_purchase_id`) on `payment_transactions` guarded by an exclusive-arc PostgreSQL `CHECK` constraint matching `purpose`. |
| **E** | **Explicit 6-Layer Supabase RLS & Prisma Role Model** | Default Supabase `postgres` role has `BYPASSRLS`; assuming RLS automatically shields Prisma queries creates a false sense of security. | `apps/api`, Supabase DB/Auth/Storage/Realtime, CI | Express RBAC is mandatory and primary. Separate migration role (`DIRECT_URL`) from least-privilege Prisma runtime role (`rally_api_role`). Enable default-deny RLS on all `public` tables for PostgREST/Data API. Document optional `NOBYPASSRLS` + `SET LOCAL` transaction mode for Prisma defense-in-depth. |

---

## 2. Next.js Incremental Migration Strategy & Risks (D1)

To preserve RALLY's exact identity and avoid a risky rewrite:
1. **Scaffold `apps/web`** with Next.js App Router, Tailwind CSS v4, and the existing brand tokens (`#FF6A2A`, `#171717`, `#FFFFFF`, `Archivo` variable font, 18° `slant`).
2. **Isolate Client Boundaries**: Wrap browser-dependent components (`Preloader`, `PageTransition` GSAP, `Grainient` WebGL2, `RallyInteractiveMap` Leaflet, `TrainerCarousel`, client cart state) explicitly in `'use client'` modules; keep Leaflet dynamically imported with `{ ssr: false }`.
3. **Migrate Route-by-Route** in parity order: Home → Locations → Memberships → Offers → Classes → Facilities → Trainers/Profile → Nutrition → Community → Reviews → Shop/Product/Cart → Contact.
4. **Visual Parity Gate**: Compare side-by-side desktop (`1440×900`) and mobile (`390×844`) screenshots of each migrated route against the current Vite app before removing the legacy Vite entrypoint.
5. **Asset Optimization**: Convert multi-megabyte `src/Public/` images (e.g. `Hana.png` 5.6 MB, 1.5–2.9 MB JPEGs) to WebP/AVIF and serve via Next.js `<Image>` to eliminate the 4 GB build heap workaround.

---

## 3. Key Technical & Business Risks

| Risk | Impact | Likelihood | Mitigation |
| :--- | :--- | :--- | :--- |
| **Next.js SSR hydration mismatches** (Leaflet, GSAP, `localStorage`, `window`) | Medium | High | Strict `'use client'` boundaries, `dynamic(..., { ssr: false })` for Leaflet, mounted guards before reading `localStorage`. |
| **Unoptimized 60+ media assets bloating builds/LCP** | High | High *(observed)* | Convert assets to WebP/AVIF and serve from Supabase Storage / Next.js `<Image>` in Phase 01. |
| **Magic Patterns hashed folder names & duplicate branch data** | Medium | High *(verified)* | Refactor into semantic domain folders and separate `branches` from `marketing_locations` (`zayed-october` canonical slug). |
| **Paymob / Kashier merchant onboarding delays** | Medium | High | Ship `MockSandboxProvider`, `ManualTransferProvider`, and `ReceptionPosProvider` first; plug real gateway credentials in later once approved. |
| **Render free-tier cold starts hurting Reception speed** | High | Medium | Use always-on Render Starter for live club operations; keep check-in SQL indexed (`< 300ms` p95). |
| **Visit / PT / stock drift under concurrent requests** | High | Medium | PostgreSQL `SELECT ... FOR UPDATE`, `CHECK >= 0`, `UNIQUE` partial ledger indexes, `Idempotency-Key`, and race integration tests. |
| **Direct Supabase Data API or privileged DB role bypassing RBAC** | Critical | Low–Med | Mandatory Express RBAC, least-privilege `rally_api_role` for Prisma runtime, default-deny RLS on every `public` table for PostgREST, never expose `service_role`. |
| **Scope creep across portals** | High | High | Follow Phase 01 → Phase 10 vertical slices with strict Definitions of Done. |

---

## 4. Documented Operational Defaults (Editable via `site_settings`)

| Setting Key | Initial Default | Scope / Behavior |
| :--- | :--- | :--- |
| `currency` | `EGP` | Stored as `DECIMAL(10,2)` everywhere. |
| `timezone` | `Africa/Cairo` | Display & daily rollups (DB timestamps strictly UTC `timestamptz`). |
| `week_start_day` | `6` (Saturday) | Matches Egypt week (Sat–Fri) in existing `schedule.ts`. |
| `upgrade_time_plan_mode` | `PRORATED_CREDIT` | Immediate upgrade crediting `(days_remaining / total_days) * price_paid_egp`. |
| `upgrade_visit_plan_mode` | `CREDIT_VALUE` | Separate rule for visit packs: credits `(visits_remaining / visits_total) * price_paid_egp` while unexpired (`CARRY_OVER_VISITS` option available). |
| `downgrade_mode` | `NEXT_RENEWAL` | Schedules downgrade at `current_subscription.ends_at`. |
| `pt_cancel_cutoff_hours` | `12` | Free cancellation before 12h; late cancel / `NO_SHOW` follows `pt_late_cancel_debit`. |
| `pt_late_cancel_debit` | `1` | Sessions debited on late cancel or no-show (set to `0` to waive). |
| `same_day_reentry_consumes_visit` | `false` | Permits legitimate re-entry after valid checkout on the same Cairo calendar day without a second visit debit on visit-based plans (configurable to `true`). |
| `demo_mode` | `true` | Displays `[DEMO SANDBOX]` indicators on simulated payments & seeded data. |

---

## 5. Readiness Gate

All 5 decisions (**D1–D5**) and 5 architectural corrections (**A–E**) are now locked and reconciled across `docs/planning/`. **No major open architectural blocker remains for starting Phase 01** once you give final sign-off on this updated package.
