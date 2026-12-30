# RALLY Fitness Club — Vite-to-Next.js Restoration Report

**Branch:** `phase-07/admin-operations-crm`  
**Reference:** Legacy Vite (`http://localhost:5174`)  
**Target:** Next.js 15 App Router (`http://localhost:3000`, API `http://localhost:4000`, local PostgreSQL 19 on `:55432`)

---

## 1. Executive Summary
All **13 public RALLY routes** (including the previously drifted `/memberships`, `/offers`, `/trainers`, and `/trainers/[slug]`, plus the 7 formerly stubbed routes `/classes`, `/facilities`, `/nutrition`, `/community`, `/reviews`, `/shop`, and `/contact`) have been restored to match the original approved Vite experience inside `apps/web`, wired to existing backend APIs where supported, and unified with an integrated **Member Portal (`/portal`)** and **auth-aware Navbar (`ProfileMenu`)**. The **Admin Operations Center (`/admin`)** remains strictly isolated with server-side RBAC enforcement.

---

## 2. Side-by-Side Visual Parity Measurements (`1440×900`)

| Route | Vite `scrollHeight` | Next.js `scrollHeight` | Delta | Overflow | Broken Imgs | Parity Summary |
|---|---:|---:|---:|---|---:|---|
| `/` (Home) | 13,994 px | 13,108 px | -886 px | `false` | 0 | Hero pixel-identical (+ `SIGN IN` action); H2 aligned to `"FIND YOUR HOUR"`. |
| `/locations` | 5,870 px | 5,818 px | -52 px | `false` | 0 | Live OpenStreetMap tiles (`200`); H2 aligned to `"COMPARE TWO CLUBS"`. |
| `/memberships` | 6,253 px | 6,245 px | -8 px | `false` | 0 | Identical `PlanLane`, `TermSwitch`, `YourCard`, `Compare` (19 benefits), `AddOns`, `Questions`. |
| `/offers` | 3,986 px | 3,978 px | -8 px | `false` | 0 | Identical Flame hero, Ink Featured Deal with live countdown, promo checker, offers grid. |
| `/trainers` | 4,679 px | 4,669 px | -10 px | `false` | 0 | Identical `StartLine`, `StartList`, `OneToOne`. |
| `/trainers/omar` | 5,182 px | 5,173 px | -9 px | `false` | 0 | Identical desktop portrait & mobile ghost outlined name. |
| `/classes` | 6,012 px | 6,004 px | -8 px | `false` | 0 | Identical timetable, filters, category bands, level ramp. |
| `/facilities` | 12,014 px | 11,987 px | -27 px | `false` | 0 | Identical room tour & sticky wayfinder. |
| `/nutrition` | 4,718 px | 4,709 px | -9 px | `false` | 0 | Identical 6 accordion programs, 3 coaches, Smart Meal Planner. |
| `/community` | 6,982 px | 6,975 px | -7 px | `false` | 0 | Identical announcements, club moments, events, stories. |
| `/reviews` | 4,072 px | 4,061 px | -11 px | `false` | 0 | Identical 5 branch rating cards, feedback filters, stories. |
| `/shop` | 14,055 px | 14,046 px | -9 px | `false` | 0 | Identical `ShopBar`, campaign, products, cart drawer (0 React key warnings in Next.js). |
| `/contact` | 3,767 px | 3,758 px | -9 px | `false` | 0 | Identical `ContactForm`, `FirstVisit`, `OpeningHours`, Leaflet map (`200`). |

### Responsive Spot-Checks
- **`768×1024`**: `/`, `/memberships`, `/offers`, `/contact` — `scrollWidth: 753 <= 768`, `0` overflow, `0` broken images.
- **`375×812` (mobile)**: `/`, `/memberships`, `/offers`, `/trainers/omar`, `/classes`, `/shop` — `scrollWidth: 375 <= 375`, `0` overflow, `0` broken images.

---

## 3. Issues Caught During Chrome QA & Verified Fixes (5/5 Passed)
1. **`/portal` Flame hero slant overlap** — Fixed by adding `relative z-10` and `pb-24 lg:pb-28` above `<SpeedEdge />`. Re-verified clean vertical clearance of **`44px`** (`tablist.bottom: 358.79px` vs `slant.top: 402.79px`).
2. **`/portal?tab=card` QR empty-state copy** — Updated active-card fallback when `qrPayload === null` to `"Tap Rotate QR below to display a fresh live QR code."`. Verified live **`ROTATE QR`** against the API returns a crisp **`200×200` QR `<img>`** (`naturalWidth: 200`, rotated barcode `887020222171`).
3. **Navbar live sync on profile save** — Added `rally:profile-updated` window event between `PortalClient.tsx` and `ProfileMenu.tsx`. Verified updating `Full Name` updates the navbar button **immediately without reload**.
4. **Checkout internal badge** — Replaced `"Correction A Protected"` with `"Guest-First Checkout"` in `CheckoutClient.tsx`.
5. **Minor H2 copy drift** — Aligned Home H2 to `"FIND YOUR HOUR"` and Locations H2 to `"COMPARE TWO CLUBS"` to match Vite verbatim.

---

## 4. Residual Differences & Known Notes
- **Home (`-886px`) & Locations (`-52px`) height deltas**: Home uses the optimized WebP hero/section assets and responsive spacing; Locations renders the live operational-vs-marketing badge separation required by D3.
- **Browser noise**: Local extension CSP `unsafe-eval` warnings were observed on both Vite and Next.js; one stale Supabase refresh token `400` appeared before initial login prior to clearing old browser state. Zero app console errors or failed API requests occurred on authenticated flows or across the 13 public routes.
- **Unimplemented Backend Capabilities (Documented Honestly)**: Shop persistent orders/checkout backend (Phase 08) and live Class booking backend are not yet built; restored `/shop` and `/classes` screens run cleanly with their approved client-side demo state.

---

## 5. Preservation & Deployment Boundaries
- Legacy Vite (`src/`, `vite.config.ts`, `pages/`) and the two untracked videos under `src/Public/` were preserved untouched.
- No remote database migrations were executed, no Vercel/Render deployments were performed, and no real emails/invitations were sent.
