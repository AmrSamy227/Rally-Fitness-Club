# RALLY Fitness Club — System Architecture

> **Pattern:** Modular Monolith API + Unified Next.js Web Application (pnpm Workspace Monorepo — D1, D2)  
> **Scope:** Single-gym organization with `branch_id` on operational entities and separate `marketing_locations` for public showcase (D3 — NOT multi-tenant SaaS).

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart LR
  subgraph Clients["Client Surfaces (Vercel — apps/web, Next.js App Router)"]
    PUB["Public Website\n/(public)"]
    MEM["Member Portal\n/portal"]
    REC["Reception & POS\n/reception"]
    TRN["Trainer Portal\n/trainer"]
    ADM["Admin & CRM\n/admin"]
  end

  subgraph API["Express Modular Monolith (Render — apps/api)"]
    MW["Auth JWT + Multi-Role RBAC +\nZod + Idempotency + Rate Limit"]
    MODS["Domain Modules:\nIdentity · Members · Branches · Locations\nMemberships · Payments · Access · Attendance\nTrainers · PT · Classes · CRM\nStore · Inventory · Orders · POS\nPromotions · Notifications · Reports · Audit"]
    PRISMA["Prisma ORM\n(rally_api_role + Transactions)"]
    PAY["PaymentProvider Adapters\n(Mock / Manual / Reception POS\n+ Paymob / Kashier Stubs)"]
  end

  subgraph SUPA["Supabase Platform"]
    PG[("PostgreSQL 15+\n(PgBouncer + Direct)")]
    AUTH["Supabase Auth\n(Email / OAuth / Invite)"]
    STOR["Supabase Storage\n(Public Media + Private Receipts)"]
    RT["Supabase Realtime\n(Staff Live Feeds)"]
  end

  subgraph EXT["External Services"]
    RESEND["Resend\n(React Email)"]
    GW["Egyptian Gateways\n(Future Live: Paymob / Kashier)"]
    VERCEL_A["Vercel Analytics /\nPostHog (Optional)"]
  end

  Clients -->|"HTTPS REST /api/v1\nBearer Supabase JWT"| MW
  Clients -->|"Auth SDK (Login/OAuth)"| AUTH
  Clients -->|"Authenticated Staff Channels"| RT
  MW --> MODS
  MODS --> PRISMA --> PG
  MODS --> PAY -.->|"Post-demo"| GW
  GW -.->|"Signed Webhooks"| MW
  MODS --> STOR
  MODS --> RESEND
  MODS -->|"Broadcast events"| RT
  Clients --> VERCEL_A
```

---

## 2. Repository Layout (pnpm Workspace Monorepo — D2)

```text
rally-platform/
├── apps/
│   ├── web/                          # Next.js (App Router) + React + TypeScript + Tailwind v4
│   │   ├── app/
│   │   │   ├── (public)/             # Incrementally migrated RALLY site (/, /locations, /memberships, /shop, ...)
│   │   │   ├── auth/                 # /auth/login, /auth/register, /auth/set-password, /auth/reset
│   │   │   ├── portal/               # Member Portal (/portal, /portal/card, /portal/membership, /portal/pt, ...)
│   │   │   ├── reception/            # Front-desk Scanner (/reception) & Unified POS (/reception/pos)
│   │   │   ├── trainer/              # Trainer Portal (/trainer, /trainer/members, /trainer/sessions)
│   │   │   └── admin/                # Admin Operations, CRM, Store, Inventory, Finance, Audit
│   │   ├── components/               # Shared UI system (tokens, buttons, tables, cards, modals)
│   │   ├── lib/                      # Typed API client, Supabase browser/server helpers, route guards
│   │   └── public/                   # Optimized static brand assets (logo, favicon, icons)
│   │
│   └── api/                          # Node.js + Express.js + TypeScript Modular Monolith
│       ├── prisma/
│       │   ├── schema.prisma         # Canonical PostgreSQL schema (no circular FKs)
│       │   ├── migrations/           # Versioned SQL migrations + DB role & RLS grants
│       │   └── seed.ts               # 1 operational branch + 5 marketing locations + demo seed
│       └── src/
│           ├── config/               # Env validation (Zod), CORS, rate limits, logger
│           ├── middleware/           # requireAuth, requirePermission, errorHandler, idempotency
│           ├── integrations/         # supabase.ts, storage.ts, realtime.ts, email.ts
│           ├── modules/              # Cohesive domain modules (router, controller, service, repo)
│           │   ├── identity/         # Auth resolution, provisional/verified linking, invites
│           │   ├── members/
│           │   ├── branches/         # Operational branches only
│           │   ├── locations/        # Public marketing & proposed locations
│           │   ├── memberships/      # Plans, benefits, time/visit upgrade engine, VisitLedger
│           │   ├── payments/         # Exclusive-arc transactions, adapters, webhooks, manual verify
│           │   ├── access/           # Opaque QR/barcode credentials, AccessLog
│           │   ├── attendance/       # Open-session check-in, checkout, re-entry policy
│           │   ├── trainers/         # Trainer profiles, availability, assignments
│           │   ├── pt/               # PT packages, sessions, PtSessionLedger
│           │   ├── classes/
│           │   ├── crm/
│           │   ├── store/
│           │   ├── inventory/
│           │   ├── orders/
│           │   ├── pos/
│           │   ├── promotions/
│           │   ├── notifications/
│           │   ├── reports/
│           │   ├── staff/            # staff_profiles, staff_roles (M2M), permission overrides
│           │   └── audit/
│           ├── app.ts                # Express app factory (testable via Supertest)
│           └── server.ts             # HTTP server bootstrap & graceful shutdown
│
├── packages/
│   └── shared/                       # Shared TS DTOs, Zod schemas, enums, PERMISSION_KEYS, error codes
│       └── src/
│
├── docs/planning/                    # Locked architecture & planning package
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json                # Strict shared TypeScript configuration
```

### Why Modular Monolith (Not Microservices)?
- Membership check-ins, payment activations, PT session debits, and POS stock deductions require **ACID PostgreSQL transactions** across modules.
- Single-gym operational scale fits cleanly on one Express service with strict internal module boundaries and zero premature distributed-systems overhead.

---

## 3. Incremental Next.js Migration Strategy (D1)

The existing Vite application is migrated **incrementally** without discarding RALLY's identity:
1. Keep the legacy Vite app referenceable until every public route passes desktop (`1440×900`) and mobile (`390×844`) visual parity verification.
2. Mark interactive/browser-only modules explicitly with `'use client'` (`Preloader`, `PageTransition`, `Grainient`, `TrainerCarousel`, `RallyInteractiveMap` with `ssr: false`, client cart/store hooks).
3. Optimize images from `src/Public/` into WebP/AVIF served via Next.js `<Image>` and Supabase Storage.
4. Preserve all existing copy, colors (`#FF6A2A`, `#171717`, `#FFFFFF`), `Archivo` italic display typography, 18° `slant`, `Wordmark`, and `SpeedEdge`.

---

## 4. Operational Branches vs. Marketing Locations (D3)

- **`branches` (Operational)**: Real physical facilities running gym operations (members' `home_branch_id`, `access_points`, `attendance_records`, `subscriptions`, `staff_profiles`, `class_schedules`, `inventory_items`, `orders`, `payment_transactions`). Demo seed creates **only 1 operational branch** (`RALLY Flagship — New Cairo`).
- **`marketing_locations` (Public Showcase)**: Marketing cards & map pins on `/locations` (`Zahraa El Maadi`, `Fifth Settlement`, `Heliopolis`, `Sheikh Zayed & October`, `Alexandria`) with `location_status` (`OPEN | COMING_SOON | PROPOSED`) and nullable `operational_branch_id`. They **never** pollute Admin branch dropdowns, staff rosters, or inventory ledgers until actually opened.

---

## 5. Precise 6-Layer Supabase & Prisma Security Model (Correction E)

> **Critical Clarification:** Supabase's default `postgres` owner role carries `BYPASSRLS`. Default-deny RLS policies do **not** automatically restrict Prisma queries running as `postgres`. Security therefore relies on **explicit separation across all 6 layers**:

| Layer | Connection / Role | Enforcement Mechanism |
| :--- | :--- | :--- |
| **1. Express API Authorization** | Primary security gate | Mandatory `requireAuth` (verifies Supabase JWT + checks DB `staff_profiles.status` / `member_profiles.status`) → `requirePermission` (union of `staff_roles` + `ALLOW` − `DENY`, **`DENY` wins**) → row-level ownership/scope check. |
| **2. Prisma Migrations (`DIRECT_URL`)** | Privileged migration owner role | Used **only** during CI/CD deploys for `prisma migrate deploy`. Never used by the running Express server. |
| **3. Prisma Runtime (`DATABASE_URL`)** | Dedicated least-privilege role **`rally_api_role`** (via PgBouncer) | Granted `SELECT/INSERT/UPDATE/DELETE` on application tables only — **no superuser, no DDL, no Auth schema write**. *(Optional future RLS-for-Prisma mode: switch to a `NOBYPASSRLS` role `rally_api_rls_role` and run `SELECT set_config('app.actor_id', ..., true)` inside every `prisma.$transaction()` so claims stay strictly transaction-scoped under PgBouncer transaction pooling.)* |
| **4. Supabase Data API (PostgREST)** | `anon` / `authenticated` | **RLS enabled on every table in `public` with default-deny policies** so browsers cannot bypass Express to read or mutate tables via the publishable key. |
| **5. Supabase Auth** | Supabase-managed `auth` schema | Email/password, verification, Google/Facebook OAuth, password reset, invite links. Never trust `user_metadata` for authorization. Express uses `SUPABASE_SERVICE_ROLE_KEY` server-side solely for invite generation, session revocation, and signed Storage URLs. |
| **6. Supabase Storage & Realtime** | Bucket policies & staff channels | `brand-public` (public read, API-only write); `member-avatars` & `payment-receipts` (**private**, accessed via short-lived signed URLs issued by Express after RBAC). Realtime channels restricted to authenticated staff with minimal non-PII payloads. |

---

## 6. Transactional & Concurrency Strategy

- **Row-Level Locking (`SELECT ... FOR UPDATE`)** inside `prisma.$transaction()` on:
  - `subscriptions` + `visit_balances` during atomic Reception check-ins.
  - `member_pt_packages` during PT session completion/late-cancel debit.
  - `inventory_items` during online checkout reservation & POS sale.
- **Idempotency & Duplicate Guards**:
  - `idempotency_keys` table supporting `Idempotency-Key` header on check-in, checkout, manual verification, and POS sale.
  - Open attendance session partial unique index: `UNIQUE(member_id) WHERE checked_out_at IS NULL`.
  - Visit debit uniqueness: `UNIQUE(attendance_id) WHERE entry_type = 'CHECKIN_DEBIT'`.
  - Webhook uniqueness: `UNIQUE(provider, provider_event_id)`.
- **Append-Only Ledgers**: `visit_ledger`, `pt_session_ledger`, `stock_movements`, `access_logs`, and `audit_logs` are never updated or deleted — corrections insert compensating reversal/adjustment rows.

---

## 7. Deployment Topology & Environment Variables

| Component | Host | Environments | Notes |
| :--- | :--- | :--- | :--- |
| `apps/web` (Next.js) | **Vercel** | Local, Staging/Preview, Production | Optimized `<Image>`, Server Components, zero server secrets. |
| `apps/api` (Express) | **Render** | Local, Staging, Production | Always-on Starter recommended for live club operations; raw body middleware on `/api/v1/payments/webhooks/:provider`. |
| DB / Auth / Storage / Realtime | **Supabase** | Dev/Staging project, Prod project | Daily automated backups; PgBouncer pooler for runtime + direct URL for migrations. |
| Email | **Resend** | Mock/console in dev; API in staging/prod | React Email templates. |

| Variable | Location | Public? | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `apps/web` | Yes | Base URL of Express API (`https://api.../api/v1`) |
| `NEXT_PUBLIC_SUPABASE_URL` | `apps/web` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `apps/web` | Yes | Publishable/anon key (PostgREST locked down by default-deny RLS) |
| `NEXT_PUBLIC_DEMO_MODE` | `apps/web` | Yes | Controls `[DEMO SANDBOX]` indicators |
| `DATABASE_URL` | `apps/api` | **Secret** | Pooled PgBouncer URL using least-privilege **`rally_api_role`** |
| `DIRECT_URL` | `apps/api` (CI/migrate only) | **Secret** | Direct privileged connection for Prisma migrations |
| `SUPABASE_URL`, `SUPABASE_JWT_SECRET` / JWKS | `apps/api` | **Secret** | JWT verification |
| `SUPABASE_SERVICE_ROLE_KEY` | `apps/api` | **Secret** | Admin Auth invites, session revocation, signed Storage URLs |
| `PAYMENT_PROVIDER_DEFAULT` | `apps/api` | Config | `mock` \| `paymob` \| `kashier` |
| `PAYMOB_*` / `KASHIER_*` | `apps/api` | **Secret** | Post-demo gateway credentials & HMAC secrets |
| `RESEND_API_KEY` | `apps/api` | **Secret** | Transactional emails |
| `CORS_ORIGINS` | `apps/api` | Config | Exact allowed frontend origins |
