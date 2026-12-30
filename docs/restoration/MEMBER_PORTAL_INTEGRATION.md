# RALLY Fitness Club — Member Portal Integration

**Route:** `/portal` (`apps/web/src/app/portal/layout.tsx`, `page.tsx`, `PortalClient.tsx`)  
**Design Language:** Unified RALLY website shell (`Header` + `Footer` + `MobileBar` + `TransitionProvider`, Flame `#FF6A2A` hero, `Ink` `#171717` workspace, `Paper` `#FFFFFF` cards, `Archivo` typography).

---

## 1. Unified Website Experience
- `/portal` shares the exact global `<Header />`, `<Footer />`, and `<MobileBar />` used by `(public)` pages.
- Members move freely between `/`, `/memberships`, `/classes`, `/trainers`, and `/portal` without losing their session or leaving the RALLY visual identity.
- Protected server-side via `apps/web/src/app/portal/page.tsx`: unauthenticated visitors are redirected to `/auth/login?next=/portal`.

---

## 2. Tabs & Live Backend API Integrations

| Tab | Query Param | Backend Endpoints Integrated | Features Displayed |
|---|---|---|---|
| **Membership** | `/portal` | `GET /api/v1/auth/me`, `GET /api/v1/subscriptions/me`, `POST /api/v1/auth/claim-provisional` | Active plan name (`planSnapshot.planName`), term, type, start/end dates, visits remaining (`visitBalance`), **Included Benefits & Entitlements** (`planSnapshot.entitlements`), visit balance ledger, quick summaries for Digital Pass & PT, and Guest-First claim flow when no member profile is linked yet. |
| **Digital Pass & Visits** | `/portal?tab=card` | `GET /api/v1/cards/me`, `POST /api/v1/cards/me/rotate`, `GET /api/v1/attendance/me` | Branded RALLY digital member card, live QR code (`qrcode` PNG `200×200`), barcode value, one-click **Rotate QR** (AES-256-GCM encrypted token rotation), and full attendance history table. |
| **PT & Sessions** | `/portal?tab=pt` | `GET /api/v1/pt/packages/me`, `GET /api/v1/pt/bookings/me`, `POST /api/v1/pt/bookings/:id/cancel` | Active PT packages (remaining/total sessions, assigned coach), scheduled PT sessions list, and session cancellation. |
| **Account & Payments** | `/portal?tab=profile` | `PATCH /api/v1/members/me`, `GET /api/v1/payments/me` | Account identity summary, inline profile edit form (`fullName`, `phone`, `trainingMode`: `INDEPENDENT` \| `WITH_TRAINER`) with live `rally:profile-updated` navbar sync, Update Password (`/auth/set-password`), Sign Out, and Payment History list. |

---

## 3. Verified Missing Backend Capabilities (No Fake Data Shown)
- **In-portal Class booking / cancellation**: Class timetable on `/classes` uses the approved demo schedule; backend class booking endpoints are not yet implemented, so no fake class booking list is shown in `/portal`.
- **Store order history**: Persistent Store order/cart backend is scheduled for Phase 08; `/shop` preserves the Vite client-side cart and wishlist experience.
- **Self-serve membership upgrade/refund**: Managed via `/memberships` -> `/memberships/checkout` (or Admin center); `/portal` links cleanly to `/memberships`.

---

## 4. Membership Journey (End-to-End)
1. Visitor explores public pages (`/`, `/memberships`, `/offers`, `/classes`, `/trainers`).
2. Clicking **`Choose <Plan>`** (Home or `/memberships`) or **`Apply Offer`** (`/offers`) navigates directly to `/memberships/checkout?plan=...&term=...` (with optional `&promo=...`).
3. Visitor completes Guest-First Checkout (preserving existing provisional guest identity rules).
4. After authentication (`/auth/login` or `/auth/register`), visitor claims any matching provisional guest membership via `/portal` (`POST /api/v1/auth/claim-provisional`).
5. Authenticated member accesses their live subscription, entitlements, digital QR/barcode card, attendance, PT packages, payments, and profile settings from the navbar `ProfileMenu`.
