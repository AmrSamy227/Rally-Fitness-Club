# RALLY Fitness Club — End-to-End User Flows

> Maps all **8 required business journeys**, reconciled with locked Decisions D1–D5 and Corrections A–E.

---

## Journey 1 — New Member (Guest Checkout → Verified Account Linking → Digital Card)

```mermaid
sequenceDiagram
  actor V as Visitor
  participant W as apps/web (/memberships -> /checkout)
  participant A as apps/api (/api/v1)
  participant P as Payment Provider (Mock / Manual / Future GW)
  participant DB as PostgreSQL (Prisma Tx)
  participant S as Supabase Auth & Resend

  V->>W: Select plan & operational branch
  W->>A: POST /subscriptions/checkout (no forced password)
  alt Email matches existing VERIFIED account & caller is guest
    A-->>W: 409 SIGN_IN_REQUIRED (never auto-link or leak profile!)
  else New email OR unlinked PROVISIONAL profile
    A->>DB: Create/reuse PROVISIONAL MemberProfile (auth_user_id=NULL) + Subscription(PENDING_PAYMENT) + PaymentTransaction(subscription_id FK, PENDING)
    A->>P: createCheckout()
    P-->>W: Sandbox / Manual Receipt UI
    V->>P: Complete payment (or Finance verifies transfer)
    P->>A: Signed Webhook / verify-manual
    A->>DB: Tx: Payment(SUCCEEDED) -> Subscription(ACTIVE) -> VisitBalance(if visit-based) -> AccessCredential(ACTIVE)
    A->>S: Send Supabase Auth invite link (never plaintext password)
    V->>S: Click link -> Verify email & set password (/auth/set-password)
    A->>DB: Link auth_user_id + flip identity_status = VERIFIED
    V->>W: Enter Member Portal (/portal) & Digital QR Card
  end
```

- **Authenticated Member Purchase**: If already logged in, purchase attaches directly to their `MemberProfile` (zero duplicates).
- **Duplicate / Failed Webhooks**: `UNIQUE(provider, provider_event_id)` prevents double activation; failed payments leave subscription `PENDING_PAYMENT` for clean retry.

---

## Journey 2 — Existing Member Renewal / Upgrade / Downgrade (D4)

- **Renewal**: Creates `SCHEDULED` subscription starting at current `ends_at` (or immediately if expired) upon verified payment.
- **Upgrade (Separate Rules — Configurable via `site_settings`)**:
  - **Time-Based Plan** (`PRORATED_CREDIT` default): Credits `(days_remaining / total_days) * price_paid_egp` toward immediate upgrade; charges difference; cancels old sub (`UPGRADED`) and activates new sub inside one transaction.
  - **Visit-Based Plan** (NEVER time-prorated!): Under default `CREDIT_VALUE`, credits `(visits_remaining / visits_total) * price_paid_egp` (while unexpired) toward the new package; under `CARRY_OVER_VISITS`, rolls unused visits onto the upgraded balance via `VisitLedger(ALLOCATION)`.
- **Downgrade**: Scheduled for next renewal (`SCHEDULED`); never silently reduces paid benefits mid-cycle.

---

## Journey 3 — Personal Training Purchase & 3-Level Session Lifecycle (Correction C)

```mermaid
flowchart LR
  A["Member buys PT Package\nPOST /pt/checkout\n(separate from gym sub)"] --> B["Verified Payment\n(exclusive-arc pt_package_id)"]
  B --> C["MemberPtPackage ACTIVE\n+ PtSessionLedger ALLOCATION\n(optional assigned_trainer_id)"]
  C --> D["Admin/Policy sets Primary Coach\ntrainer_assignments\n(PRIMARY, keeps history)"]
  D --> E["Book PT Session\npt_sessions.trainer_id\n(defaults to package/primary;\nallows substitute coach!)"]
  E --> F{"Session Outcome"}
  F -->|Completed| G["Debit 1 session\nPtSessionLedger\n+ Save notes"]
  F -->|Cancel >= 12h default cutoff| H["No debit\n(CANCELLED_FREE)"]
  F -->|Late Cancel / No-Show| I["Configurable debit\n(default 1 session)"]
```

- Changing a primary coach closes the previous `trainer_assignments` row (`is_active = false`, `ended_at = now()`) and inserts a new row — history is preserved.
- PT session balances remain **completely separate** from gym membership visit balances.

---

## Journey 4 — Reception Atomic Check-In & Legitimate Re-Entry (D4)

```mermaid
sequenceDiagram
  actor M as Member
  actor R as Receptionist
  participant UI as /reception (Scanner)
  participant API as POST /reception/check-in
  participant DB as PostgreSQL (Tx + Row Lock)
  participant RT as Supabase Realtime

  M->>R: Present QR / Barcode (or manual lookup)
  R->>UI: Scan opaque token + client Idempotency-Key
  UI->>API: { method, credentialToken | memberId, accessPointId }
  API->>DB: BEGIN -> Check Idempotency-Key -> Lock Subscription & VisitBalance (FOR UPDATE)
  alt Duplicate Idempotency-Key
    API-->>UI: Return cached original response (no double debit!)
  else Open attendance session already exists (checked_out_at IS NULL)
    API->>DB: Insert AccessLog(ALREADY_CHECKED_IN) -> COMMIT
    API-->>UI: 200 ALREADY_CHECKED_IN (existing session shown, zero debit)
  else Valid closed/no session + active sub + entitlements + visits (or free same-day re-entry)
    API->>DB: Insert AttendanceRecord + VisitLedger(-1 only if required by policy & VISIT_BASED) + AccessLog(GRANTED) -> COMMIT
    API-->>RT: Broadcast live check-in event
    API-->>UI: 200 GRANTED + Member card, plan, remaining visits
  else Invalid / Expired / Suspended / No Visits / Revoked
    API->>DB: Insert AccessLog(DENIED, denial_reason) -> COMMIT
    API-->>UI: 422 DENIED + Exact reason
  end
```

- **Legitimate Re-Entry After Checkout**: When a member checks out (`POST /reception/check-out/:attendanceId`), `checked_out_at` is set. Returning later (even within minutes!) is **allowed** — no rigid 5-minute lockout. On visit-based plans, `site_settings.same_day_reentry_consumes_visit` (`false` default) controls whether a same-day return debits another visit.

---

## Journey 5 — CRM Lead Creation & Conversion

- Public Contact, Book a Tour, Footer Free Pass, and Offer forms post to `POST /leads/public` (rate limited + honeypot).
- Sales staff assign owner, log activities (`crm_activities` with visibility scope), and track follow-ups.
- When a verified purchase completes for the same normalized email/phone (after login or verified email link), `leads.converted_member_id` links automatically and `status` becomes `CONVERTED`.

---

## Journey 6 — Online Store Checkout & Fulfillment

- Cart → `POST /orders/checkout` (server computes authoritative totals, reserves stock inside transaction, creates `Order` + `PaymentTransaction` with exclusive-arc `order_id`).
- Verified payment converts `stock_reserved` into `ONLINE_SALE` stock deduction and sets `Order = PAID`.
- Failed/expired payment releases reserved stock (`StockMovement(RELEASE)`).
- Store staff progress fulfillment: `PROCESSING` → `READY_FOR_PICKUP` → `COMPLETED`.

---

## Journey 7 — Reception / Store Unified POS Sale

- Authorized staff (`pos:sell`, e.g., `RECEPTIONIST` + `STORE_EMPLOYEE`) scans/searches products, optionally attaches a member or leaves as walk-in, selects `CASH` / `CARD` terminal.
- `POST /pos/sales` atomically checks `stock_on_hand - stock_reserved >= qty`, creates `Order(channel='POS', status='COMPLETED')`, `OrderItem` snapshots, `PaymentTransaction(order_id, provider='RECEPTION_POS', status='SUCCEEDED')`, `StockMovement(POS_SALE)`, and returns receipt data.

---

## Journey 8 — Admin Daily Operations Center

- Admin logs in and views real-time queues scoped to **actual operational `branches`** (proposed `marketing_locations` are managed separately under Public Site → Locations).
- Actions include approving manual transfers (`payments:verify`), managing `site_settings` policies, assigning primary/package/session trainers, managing multi-role `staff_roles`, reviewing inventory alerts, and inspecting immutable `audit_logs`.
