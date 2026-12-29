# RALLY Fitness Club — Product Requirements Document (PRD)

> **Product:** RALLY Fitness Club Digital Ecosystem  
> **Scope:** Single-gym, modular commercial platform (NOT multi-tenant SaaS)  
> **Status:** Architecture Locked (Phase 00 Final Review — 2026-12-30)

---

## 1. Product Vision

Transform RALLY Fitness Club from a static marketing website and demo shop into **one unified, commercial-grade Gym Management Platform** connecting public discovery, membership sales, member self-service, front-desk access control, personal training, internal CRM, online & in-club retail (POS), classes, payments, and executive reporting on a single relational source of truth.

---

## 2. Target Audiences & Personas

| # | Audience | Primary Goal | Primary Surface |
| :--- | :--- | :--- | :--- |
| 1 | Public Visitors | Explore RALLY brand, locations, facilities, plans, trainers, classes, offers, shop | Public Website (`(public)/`) |
| 2 | Prospective Members / Leads | Compare plans, submit inquiry, book tour, or purchase first membership without forced upfront signup | Public Website + Guest Checkout |
| 3 | Registered Members | View status, scan digital QR card, renew/upgrade, manage PT & class bookings, review history & orders | Member Portal (`portal/`) |
| 4 | Reception Staff | Fast check-in via QR/barcode/manual search, resolve denials, handle walk-in POS & cash payments | Reception Workspace (`reception/`) |
| 5 | Personal Trainers | Manage assigned members, availability, PT schedule, session completion & progress notes | Trainer Portal (`trainer/`) |
| 6 | CRM / Sales Staff | Convert leads, track follow-ups, view customer timelines, handle inquiries/complaints & retention | Admin CRM (`admin/crm/`) |
| 7 | Store & Inventory Staff | Manage catalog, variants, stock adjustments, fulfillment, online orders & POS checkout | Admin Store + Reception POS |
| 8 | Management / Admins / Finance | Configure plans & policies, approve manual transfers, assign trainers, govern multi-role RBAC, review audit logs & financial analytics | Admin Operations Center (`admin/`) |

---

## 3. Core Product Principles

1. **Single Source of Truth**: Website prices, plans, benefits, trainers, schedules, and stock come from PostgreSQL via the Express API.
2. **Operational vs. Marketing Location Clarity (D3)**: Real operating `branches` (owning members, staff, attendance, payments, inventory) are strictly separated from public/proposed `marketing_locations`.
3. **Domain Separation**: Auth identity ≠ Member Profile (`PROVISIONAL` vs `VERIFIED`) ≠ Gym Subscription ≠ PT Package ≠ Primary Trainer Assignment ≠ Session Trainer ≠ Class Booking ≠ Store Order.
4. **Zero Silent Mutations**: Visits, PT sessions, inventory stock, subscription overrides, and manual payments are governed by immutable ledgers and audit logs.
5. **Guest-First, Anti-Takeover Onboarding (A)**: Visitors can buy without creating a password first; existing verified accounts are never silently linked without authentication/email verification.
6. **Configurable Policies (D4)**: Upgrade/downgrade, PT cancellation cutoff, and same-day re-entry rules live in `site_settings`, not hardcoded constants.
7. **Egypt-Ready Payments (D5)**: Provider abstraction shipping `MOCK_SANDBOX`, `MANUAL_TRANSFER`, and `RECEPTION_POS` first, ready for `PAYMOB`/`KASHIER` after merchant approval.

---

## 4. Module Requirements Summary

### M1. Public Website (`apps/web/app/(public)/`)
- Incrementally migrated from existing Vite app preserving RALLY identity, GSAP/Framer animations, dark Leaflet map, and assets (**D1**).
- Pages: Home, About, Facilities, Locations (powered by `marketing_locations`), Memberships, Offers, Trainers & Profile, Classes, Nutrition & Smart Meal Planner, Community, Reviews, Shop & PDP, Cart & Checkout, Contact/FAQ, Sign In.
- Contact / Book a Tour / Footer Free Pass forms persist directly as CRM Leads.

### M2. Identity, Guest Checkout & Multi-Role Staff (A & B)
- Support optional early registration (email/password, Google OAuth, Facebook OAuth when configured) and guest checkout.
- Three distinct identity states: **Provisional Member Record** (`auth_user_id = NULL`, `PROVISIONAL`), **Verified Member Profile** (`VERIFIED`), and **Authenticated Account** (`auth.users`).
- Never link an unauthenticated guest checkout to an existing verified Auth account solely by matching email.
- Staff support **multiple roles** via `staff_roles` (e.g., `RECEPTIONIST` + `STORE_EMPLOYEE`) plus explicit `ALLOW` / `DENY` overrides (`DENY` always wins).

### M3. Member Portal (`portal/`)
- Dashboard: status, active plan, validity dates, remaining days/visits, digital card preview, next PT session, assigned trainer, upcoming classes, recent check-ins, orders, notifications.
- Membership Management: renew, **upgrade** (separate rules for time-based vs visit-based plans), **schedule downgrade** at next renewal, view entitlements & history.
- Digital Membership Card: opaque rotating QR code + barcode (server-validated; revocable & re-issuable; zero PII in QR).
- Account & Security: profile edits, password change, OAuth linking, notification preferences.

### M4. Membership Engine (D4)
- Time-based plans: Monthly, Quarterly, Semiannual, Annual, Custom days.
- Visit-based plans: 5, 10, 20, or custom visit packs — **with configurable expiry date**.
- Configurable `Benefit` catalog & per-plan `PlanEntitlement`.
- **Separate Upgrade Rules (configurable in `site_settings`)**:
  - **Time-based**: Immediate upgrade crediting prorated remaining value `(days_remaining / total_days) * price_paid_egp`.
  - **Visit-based**: Never time-prorated; credits remaining unexpired visit value `(visits_remaining / visits_total) * price_paid_egp` (or carries over remaining visits when `visit_upgrade_mode = 'CARRY_OVER_VISITS'`).
- **Downgrade**: Scheduled for next renewal (`SCHEDULED`); never strips active paid benefits mid-cycle.
- Subscription lifecycle: `PENDING_PAYMENT`, `SCHEDULED`, `ACTIVE`, `EXPIRED`, `SUSPENDED`, `CANCELLED`.
- Immutable `VisitLedger`: `ALLOCATION`, `CHECKIN_DEBIT`, `ADMIN_ADJUSTMENT`, `REVERSAL`.

### M5. Personal Training & Trainer Portal (`trainer/` — Correction C)
- Separate 3 concepts:
  1. **Primary Trainer Assignment** (`trainer_assignments`, `PRIMARY` \| `SECONDARY`, full history).
  2. **PT Package Assigned Trainer** (`member_pt_packages.assigned_trainer_id`).
  3. **Individual Session Trainer** (`pt_sessions.trainer_id`, allows substitutes/specialists).
- Separate `PtPlan` & `MemberPtPackage` balances from general gym membership visits.
- PT Cancellation default: **12 hours free cutoff** (`site_settings.pt_cancel_cutoff_hours`); late cancel / `NO_SHOW` deducts 1 session per configurable `site_settings.pt_late_cancel_debit`.
- Restricted Trainer Portal: today's/upcoming sessions, assigned clients only (zero financial/CRM data), availability, session completion & notes.

### M6. Reception & Access Control (`reception/` — D4)
- High-contrast dark front-desk interface optimized for USB scanner input + manual lookup (name / phone / member number).
- Atomic check-in validation using **`Idempotency-Key`** + **open attendance session check** (`checked_out_at IS NULL`) + `UNIQUE(attendance_id)` debit guard — **no rigid 5-minute lockout blocking valid re-entry after checkout**.
- Legitimate re-entry after a valid checkout is permitted per configurable `site_settings.same_day_reentry_consumes_visit` (`false` default: same-day return does not double-charge a visit).
- Clear outcomes: `GRANTED`, `ALREADY_CHECKED_IN` (no double debit), or explicit `DENIED_*` reason (`SUBSCRIPTION_EXPIRED`, `PAYMENT_PENDING`, `NO_REMAINING_VISITS`, `MEMBERSHIP_SUSPENDED`, `CREDENTIAL_INVALID_OR_REVOKED`, `ACCESS_NOT_INCLUDED`).
- Live shift check-in feed via Supabase Realtime + quick check-out.

### M7. Attendance Management
- Separate from raw `AccessLog` (which retains denied and duplicate scan attempts).
- Filter by date range, member, plan, operational branch, access point.
- CSV export & auditable correction notes.

### M8. Internal CRM (`admin/crm/`)
- Leads pipeline: `NEW`, `CONTACTED`, `INTERESTED`, `TRIAL_REQUESTED`, `CONVERTED`, `LOST`.
- Unified Member CRM Timeline with role-scoped note visibility (`ALL_STAFF`, `CRM_ADMIN`, `ADMIN_FINANCE`).
- Operational segments: Active, Expiring Soon (≤7d), Recently Expired, Inactive (14d+), Frequent, Low Attendance, PT vs Independent, Abandoned Checkout, Store Customers.

### M9. Store, Inventory & Unified POS
- Public catalog with categories, collections, variants, search, filters, real stock status, cart, checkout, orders.
- Admin catalog, variant, media, discount & stock adjustment management (`StockMovement` append-only).
- Unified Reception/Store POS deducting from the exact same `inventory_items` & `orders` tables (`channel: ONLINE | POS`).

### M10. Classes & Bookings
- `ClassType`, recurring `ClassSchedule`, dated `ClassInstance`, `ClassBooking` + waitlist auto-promotion, eligibility via `GROUP_CLASSES` entitlement.

### M11. Payments & Financial Management (D5 & Correction D)
- Exclusive-arc FK links on `payment_transactions` (`subscription_id`, `pt_package_id`, `order_id`, `addon_purchase_id`) — full referential integrity, no polymorphic UUIDs.
- Initial providers: `MOCK_SANDBOX`, `MANUAL_TRANSFER` (private receipt upload -> Finance approval), `RECEPTION_POS`.
- Future-ready interface for `PAYMOB` / `KASHIER` (actual method availability depends on merchant approval & enabled features).
- Segmented revenue reporting: **Membership** vs **Personal Training** vs **Retail Store**.

### M12. Admin Operations Center (`admin/`), Notifications & Reporting
- Grouped 7-domain sidebar, live KPIs & actionable queues from real DB queries (never hardcoded).
- Operational branch selector reflects **only actual `branches`**, never proposed `marketing_locations`.
- Editable `site_settings` for D4 business policies (audited).
- Resend + React Email transactional notifications + in-app alerts + consent-aware delivery logs.
- Optional PostHog analytics post-MVP with PII/input masking.

---

## 5. Non-Functional Requirements

| Category | Target |
| :--- | :--- |
| Security | Zero exposed secrets; mandatory Express RBAC; `DENY`-wins overrides; default-deny PostgREST RLS; immutable ledgers. |
| Performance | Reception check-in p95 `< 300ms`; paginated lists (`max 100/page`); WebP/AVIF Next.js images. |
| Reliability | Atomic DB transactions with `SELECT ... FOR UPDATE`; `Idempotency-Key` on check-in, checkout, verify, and POS. |
| Accessibility | WCAG 2.1 AA (`>= 4.5:1`), keyboard nav, visible focus rings, `44×44px` touch targets (`48px+` on Reception). |
| Responsiveness | Desktop (`>= 1280px`), Tablet (`768–1279px` Reception/Trainer), Mobile (`360–767px` Member Portal & Public). |
