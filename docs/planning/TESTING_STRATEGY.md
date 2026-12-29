# RALLY Fitness Club — Testing & QA Strategy

> **Objective:** Guarantee financial correctness, multi-role access-control integrity, race-condition safety, visual parity during Next.js migration, and smooth cross-device UX.

---

## 1. Testing Pyramid

| Layer | Tooling | Focus | Target |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Vitest | Pricing, promo math, **separate time-based vs visit-based upgrade calculators**, Egyptian phone normalization, state transitions, **`resolveEffectivePermissions` (`DENY`-wins)**, ledger reconciliation | Core domain rules ≥ 90% |
| **Integration Tests** | Vitest + Supertest + Test PostgreSQL | Express routes, Zod validation, JWT/multi-role RBAC, Prisma transactions, exclusive-arc FK checks, webhooks, open-session check-ins, stock locks, PostgREST RLS | 100% of critical workflows & auth gates |
| **End-to-End (E2E)** | Playwright | All 8 user journeys on Desktop (`1440×900`) & Mobile (`390×844`) | 8 golden journeys |
| **Visual Parity, A11y & Perf** | Chrome DevTools / Lighthouse / axe-core | Side-by-side Next.js vs legacy Vite screenshots (D1), contrast ≥ 4.5:1, keyboard traps, 44px touch targets (`48px+` Reception), LCP/CLS | Zero critical a11y/console errors |

---

## 2. Mandatory Security, Integrity & Concurrency Test Scenarios

1. **Duplicate Payment Webhook**: Two concurrent identical signed webhooks → **1** `WebhookEvent` processed, **1** `ACTIVE` subscription, **1** `VisitLedger` allocation.
2. **Forged / Invalid HMAC Webhook**: → `401 Unauthorized`, zero DB mutation.
3. **Price Tampering**: Client submits `{ price: 1, discount: 9999 }` → server ignores and computes authoritative DB price.
4. **Exclusive-Arc FK Constraint (Correction D)**: Attempt inserting a `payment_transactions` row with **0** or **2** target FKs (or mismatched `purpose` vs FK) → PostgreSQL rejects with `CHECK` violation.
5. **Unauthenticated Guest Matching Verified Email (Correction A)**: Guest submits checkout with an email already belonging to a `VERIFIED` account → `409 SIGN_IN_REQUIRED`, zero linking, zero data leakage.
6. **Multi-Role + Explicit `DENY` Override (Correction B)**: Staff assigned `RECEPTIONIST` + `STORE_EMPLOYEE` succeeds on both `/reception/check-in` and `/pos/sales`; adding `DENY` override on `pos:sell` immediately returns `403 Forbidden` even though `STORE_EMPLOYEE` grants it.
7. **Open-Session Check-In vs. Legitimate Re-Entry (D4)**:
   - Scanning twice while `checked_out_at IS NULL` → returns `200 ALREADY_CHECKED_IN`, **0** extra attendance rows, **0** extra visit debits.
   - Sending the same `Idempotency-Key` concurrently on last remaining visit → **exactly 1** debit (`visits_remaining = 0`), cached response returned on retry.
   - Valid `check-out` followed by immediate return scan → **permitted** (no rigid timer lockout); visit debit obeys `site_settings.same_day_reentry_consumes_visit`.
8. **Revoked Credential Scan**: Rotate QR card, scan old token → `422 CREDENTIAL_INVALID_OR_REVOKED` logged in `access_logs`.
9. **3-Level Trainer Scope / IDOR (Correction C)**: Trainer A tries to access Trainer B's client or club revenue → `403 Forbidden`; Trainer A assigned as substitute on 1 `pt_session` can complete **that session** without gaining access to unrelated packages or financial fields.
10. **Concurrent Stock Oversell**: Online checkout + POS sale simultaneously request the last `1` unit → **exactly 1** succeeds, other gets `409 INSUFFICIENT_STOCK`.
11. **Operational Branches vs. Marketing Locations (D3)**: Verify Admin operational branch selectors return only `branches` (1 demo flagship), never proposed `marketing_locations`.
12. **Prisma Role & PostgREST RLS Check (Correction E)**: Verify `anon` / `authenticated` requests against Supabase PostgREST are denied on operational/financial/CRM/ledger tables; verify `rally_api_role` cannot execute DDL (`DROP`/`ALTER`).
13. **Offboarded Staff JWT**: Valid unexpired token for a staff member set to `OFFBOARDED` → immediately rejected (`401/403`).

---

## 3. Seed & Demo Data Verification
- Idempotent `apps/api/prisma/seed.ts` creates:
  - **1 operational branch** (`RALLY Flagship — New Cairo`) in `branches`.
  - **5 public marketing locations** in `marketing_locations` (only Fifth Settlement linked optionally if marked `OPEN`; others `PROPOSED`/`COMING_SOON` with `operational_branch_id = NULL`).
  - Plans (`Pace`, `Stride`, `Sprint` + 10-visit pack), benefits, 5 coaches + 3 nutritionists, 54+ shop products, sample leads, members (provisional & verified), PT packages, sessions, orders, and 1 test account per role.
  - All seeded payment rows carry `is_simulated = true`.

---

## 4. CI Pipeline Checks (Per Pull Request)
1. `pnpm typecheck` (`tsc --noEmit` across `web`, `api`, `shared`)
2. `pnpm lint`
3. `pnpm test:unit`
4. `pnpm test:integration` (ephemeral Postgres with `rally_api_role`)
5. `pnpm build` (`apps/web` + `apps/api`)
6. `pnpm test:e2e` (staging / preview / main)
