# RALLY Fitness Club — Security, Reliability & Auditability Plan

> **Locked Corrections Incorporated:** A (anti-account-takeover guest checkout), B (`staff_roles` M2M + `DENY`-wins), D (exclusive-arc payment FK integrity), E (6-layer Supabase RLS & Prisma DB role model).

---

## 1. Precise 6-Layer Supabase & Prisma Security Model (Correction E)

> **Critical Warning:** Supabase's default `postgres` owner role carries **`BYPASSRLS`**. Default-deny RLS does **not** automatically protect Prisma queries executed as `postgres`. Security MUST be understood and enforced explicitly across all 6 layers:

| Layer | Who Connects | Security Mechanism |
| :--- | :--- | :--- |
| **1. Express API Authorization** *(Primary Mandatory Gate)* | All `apps/web` requests | `requireAuth` (verifies Supabase JWT + checks live DB `staff_profiles.status` / `member_profiles.status`) → `requirePermission` (union of `staff_roles` + `ALLOW` − `DENY`, **`DENY` always wins**) → row-level scope/field projection. |
| **2. Prisma Migrations (`DIRECT_URL`)** | CI/CD deploy pipeline only | Privileged DB owner role used strictly for `prisma migrate deploy`. Never injected into the running Express server. |
| **3. Prisma Runtime (`DATABASE_URL` via PgBouncer)** | `apps/api` runtime | Dedicated least-privilege role **`rally_api_role`** (granted CRUD only on app tables; no DDL, no superuser, no `auth` writes). **Optional future defense-in-depth:** switch to a `NOBYPASSRLS` role (`rally_api_rls_role`) and call `SELECT set_config('app.actor_id', ..., true)` inside every `prisma.$transaction()` (safe under PgBouncer transaction pooling). |
| **4. Supabase Data API (PostgREST)** | Browser publishable key (`anon` / `authenticated`) | **RLS enabled on every `public` table with default-deny policies.** Prevents anyone holding the public anon/publishable key from bypassing Express to read or modify tables directly. |
| **5. Supabase Auth** | Users + Express Admin SDK | Password hashing, email verification, OAuth, password reset, invite links. **NEVER** use `raw_user_meta_data` / `user_metadata` for authorization (user-editable!). Keep `SUPABASE_SERVICE_ROLE_KEY` strictly on Render. |
| **6. Supabase Storage & Realtime** | Users & Staff | `brand-public` (public read, API-only write). `member-avatars` & `payment-receipts` (**private buckets**, short-lived signed URLs issued by Express after RBAC). Realtime channels restricted to authenticated staff with minimal non-PII event payloads. |

---

## 2. Threat Model & Mitigations

| Threat | Mitigation |
| :--- | :--- |
| **Guest checkout account takeover via email matching (Correction A)** | Unauthenticated checkout matching a `VERIFIED` / `auth_user_id != NULL` account returns `409 SIGN_IN_REQUIRED` — never auto-links and never leaks member info. Linking a `PROVISIONAL` profile requires verified email ownership (`email_verified = true`) or Supabase invite completion. |
| **Privilege escalation across combined staff roles (Correction B)** | Multi-role union from `staff_roles`, followed by `ALLOW`, followed by `DENY` (**`DENY` always wins**). Admins cannot edit `OWNER_SUPER_ADMIN` accounts or remove their own `DENY` overrides. |
| **Offboarded staff reusing unexpired JWT** | Express verifies `staff_profiles.status === 'ACTIVE'` on every request (no blind trust in JWT expiry alone) AND revokes Supabase sessions on offboarding. |
| **Client-side price / balance tampering** | Backend ignores client-supplied prices, discounts, totals, and visit counts; computes all values from PostgreSQL inside transactions. |
| **Forged / replayed payment webhooks** | Raw-body HMAC verification (`express.raw`) on `/api/v1/payments/webhooks/:provider`, `UNIQUE(provider, provider_event_id)` in `webhook_events`, and amount/currency verification against `payment_transactions`. |
| **Polymorphic/orphaned payment bugs (Correction D)** | Exclusive-arc PostgreSQL `CHECK` constraint enforces real FK integrity to exactly one target entity (`subscription_id`, `pt_package_id`, `order_id`, `addon_purchase_id`). |
| **Double visit / PT / stock deduction under races** | `Idempotency-Key`, `SELECT ... FOR UPDATE`, `UNIQUE(member_id) WHERE checked_out_at IS NULL`, `UNIQUE(attendance_id) WHERE entry_type = 'CHECKIN_DEBIT'`, and `CHECK >= 0` constraints. |
| **QR / Barcode credential forgery or PII leak** | Opaque 32-byte CSPRNG token (zero PII in QR), stored as SHA-256 hash (`token_hash`) with 8-char `token_prefix`; supports instant revoke & rotation. |
| **Malicious file uploads** | MIME allowlist (`jpeg/png/webp`, plus `pdf` for receipts), 5 MB limit, magic-byte check, random UUID paths, private bucket for receipts. |
| **Public endpoint abuse / spam** | `express-rate-limit` per IP/user + honeypot on `/leads/public`. |
| **CORS / Header / Log leakage** | Exact `CORS_ORIGINS` allowlist, `helmet()`, Pino redaction of `authorization`, `cookie`, `password`, `token`, `credentialToken`, and secrets. |

---

## 3. Backup, Migrations & Recovery
- All schema changes via versioned Prisma migrations committed to Git — zero ad-hoc production edits.
- Daily automated Supabase backups (PITR recommended before live club launch) + tested restore drill to staging.
