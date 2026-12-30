# RALLY Fitness Club — Vite to Next.js Restoration Map

**Source of Truth (Legacy Vite):** `src/` (root `index.html`, `src/main.tsx`, `src/pages/index.ts`, `src/shared/`)  
**Target Next.js App:** `apps/web/src/` (App Router)  
**Backend API:** `apps/api/src/` (`/api/v1`)  
**Shared Contracts:** `packages/shared/src/`

---

## 1. Shell, Navigation, Brand & Motion Parity

| Original Vite File | Purpose | Next.js Destination | Status | Notes / Integration |
|---|---|---|---|---|
| `src/shared/site/Header.tsx` | Fixed transparent-to-ink top navbar, scroll progress bar, `The club` menu, `Join Rally` CTA | `apps/web/src/components/site/Header.tsx` | **Restored + Auth-Aware** | Logged-out: `Sign In` + `Join Rally`. Authenticated: `ProfileMenu` with avatar initials, name, member number, dropdown (`Member Portal`, `Digital Pass & Attendance`, `PT & Sessions`, `Account Settings`, `Sign Out`, and staff-only `Staff / Admin Center`). |
| `src/shared/site/ClubMenu.tsx` | `The club` dropdown (`Locations`, `Facilities`, `Trainers`, `Community`, `Reviews`) | `apps/web/src/components/site/ClubMenu.tsx` | **Restored** | Exact styling and transition navigation preserved. |
| `src/shared/site/MobileMenu.tsx` & `MobileBar.tsx` | Mobile slide-over nav & bottom quick bar | `apps/web/src/components/site/MobileMenu.tsx`, `MobileBar.tsx` | **Restored + Auth-Aware** | Shows `Join Rally` + `Sign In` when logged out; `Member Portal` + `Sign Out` when authenticated. |
| `src/shared/site/Footer.tsx` | Ready to Rally + 3-Day Free Pass form + 4 link columns + App Store/Google Play | `apps/web/src/components/site/Footer.tsx` | **Restored** | Shared across `(public)` and `/portal`. |
| `src/shared/site/Preloader.tsx` & `PageTransition.tsx` | First-visit treadmill preloader + GSAP runner page transition | `apps/web/src/components/site/Preloader.tsx`, `PageTransition.tsx` | **Restored** | Shared across `(public)`; `TransitionProvider` also wraps `/portal`. |
| `src/shared/kit/Button.tsx` | Slanted brand button | `apps/web/src/legacy/shared/kit/Button.tsx` | **Restored + Adapted** | Intercepts internal `href` clicks (`/` or `#`) via `useGo()` for smooth Next.js transitions. |
| `src/shared/styles/*` | Brand tokens (`#FF6A2A` Flame, `#171717` Ink, `#FFFFFF` Paper, `#F6F6F5` Canvas, `Archivo`) | `apps/web/src/app/globals.css` | **Restored** | Exact Tailwind v4 `@theme` and utility classes (`tone-*`, `type-*`, `slant`, `ease-run`). |

---

## 2. All Public Pages & Sections Mapping

| Vite Screen / Page | Original Sections & Components | Next.js Route | Status | Backend Integration |
|---|---|---|---|---|
| `src/qDVmPDss5fST7pDRVtPd2y.screen` (`Landing`) | Hero, About, Training, Why, Facilities, Classes (`Find your hour`), Trainers, Stories, Membership, Join, Contact | `apps/web/src/app/(public)/page.tsx` | **Restored** | `Membership.tsx` routes `Choose <Plan>` to `/memberships/checkout?plan=...&term=...m`; `Join.tsx` fires non-blocking `POST /api/v1/leads/public`. |
| `src/gdHWbetaiyJYeTL57sSv5w.screen` (`OurLocations`) | Interactive dark/orange Leaflet map + directory + `Compare two clubs` | `apps/web/src/app/(public)/locations/page.tsx` | **Restored + Verified** | `GET /api/v1/locations` + OpenStreetMap tiles (`200`). |
| `src/kMoHY6fUuGYUwT5U6qZURy.screen` (`Memberships`) + `src/shared/membership` | Slanted `PlanLane` lanes (`Pace`/`Stride`/`Sprint`), `TermSwitch`, `YourCard` interactive MemberCard, `Compare` (19 benefits), `AddOns` (4), `Questions` | `apps/web/src/app/(public)/memberships/page.tsx` | **Restored + API-Wired** | Hydrates live pricing/terms via `GET /api/v1/membership-plans`, renders active flexible passes below core lanes, routes CTAs to `/memberships/checkout?plan=...&term=...m`. |
| `src/kaLTyMYZi3oQhz7kPEZVnx.screen` (`OffersAndDeals`) | Flame hero, Ink Featured Deal with live ticking countdown, promo code validator bar, category pills, Paper offers grid | `apps/web/src/app/(public)/offers/page.tsx` | **Restored + API-Wired** | Hydrates live promotions via `GET /api/v1/promotions/active`; `Apply Offer` and promo checker route directly to `/memberships/checkout?plan=...&promo=...`. |
| `src/sDgrXYfAQbFTgNT9NCqevy.screen` (`Trainers`) | `StartLine` specialty filter & 5-coach lineup, `StartList`, `OneToOne` | `apps/web/src/app/(public)/trainers/page.tsx` | **Restored + Verified** | Preserves exact Vite layout; coach cards link to `/trainers/[slug]`. |
| `src/niEXpgVH3kjWj5khoCL2Qi.screen` (`TrainerProfile`) | `Intro` (desktop portrait + mobile ghost outlined name), `Story`, `FirstSession`, `Week`, `NextUp` | `apps/web/src/app/(public)/trainers/[slug]/page.tsx` | **Restored + Verified** | Real dynamic App Router route for `salma`, `karim`, `omar`, `nour`, `youssef`. |
| `src/wPhq3EmxZ6Q4qG1Ynjt8ds.screen` (`Classes`) | `Filters`, `WeekTrack` / `DayLanes`, `CategoryBand`, `LevelRamp` | `apps/web/src/app/(public)/classes/page.tsx` | **Restored + Verified** | Full interactive timetable & filters (client demo timetable; backend class booking not yet implemented). |
| `src/n83dV9fnfLgq2croktnEW8.screen` (`Facilities`) | `Arrival`, `Wayfinder`, `Strength`, `Cardio`, `Functional`, `Cycling`, `Studio`, `Changing`, `Visit` | `apps/web/src/app/(public)/facilities/page.tsx` | **Restored + Verified** | Full interactive room tour with sticky wayfinder. |
| `src/pages/Nutrition.tsx` | 6 accordion nutrition programs, 3 Nutrition Coaches (`Hana`, `Yahya`, `Mariam`), Smart Meal Planner | `apps/web/src/app/(public)/nutrition/page.tsx` | **Restored + Verified** | Exact Vite visual parity; WebP optimized portraits. |
| `src/pages/Community.tsx` | Announcements, Club Life grid, Events & Workshops filters, Member Success Stories | `apps/web/src/app/(public)/community/page.tsx` | **Restored + Verified** | Exact Vite visual parity. |
| `src/fL6syps2jqp3FkZKNWEuWv.screen` (`ReviewsAndStories`) | 5 branch rating cards, Member Feedback filters, Success Stories | `apps/web/src/app/(public)/reviews/page.tsx` | **Restored + Verified** | Exact Vite visual parity. |
| `src/qGau2obt1ZvZ1Z4D8L8Mhi.screen` + `nNSDuifquA48oyL12zSEUh.screen` + `bmbg3JiSULJotQZ5PP56Mx.screen` (`Shop`, `Product`, `Cart`) | `ShopBar`, `Campaign`, `NewArrivals`, `Nutrition`, `Collections`, `BestSellers`, `CategoryLanes`, `Drops`, `Catalogue`, `MemberLane`, `CartDrawer`, `Product`, `CartAndCheckout` | `apps/web/src/app/(public)/shop/page.tsx` | **Restored + Verified** | Query-routed (`?category=`, `?product=`, `?cart=1`) client store; Phase 08 will wire persistent Store backend. |
| `src/gtHHJqPmbGyPfcRp3HvHFZ.screen` (`ContactAndJoin`) | `ContactForm`, `FirstVisit`, `OpeningHours`, `FindUs` (SSR-safe `next/dynamic` Leaflet map) | `apps/web/src/app/(public)/contact/page.tsx` | **Restored + API-Wired** | `ContactForm` & `InquiryForm` fire non-blocking `POST /api/v1/leads/public` while keeping receipt UX. |

---

## 3. Member Portal & Admin Isolation Mapping

| Surface | Next.js Destination | Layout & Isolation | Backend Integration |
|---|---|---|---|
| **Member Portal** | `apps/web/src/app/portal/{layout,page,PortalClient}.tsx` | Unified RALLY website shell (`Header` + `Footer` + `MobileBar` + `TransitionProvider`) with Flame hero & slanted tabs | `GET /auth/me`, `POST /auth/claim-provisional`, `PATCH /members/me`, `GET /subscriptions/me`, `GET /payments/me`, `GET /cards/me`, `POST /cards/me/rotate`, `GET /attendance/me`, `GET /pt/packages/me`, `GET /pt/bookings/me`, `POST /pt/bookings/:id/cancel`. |
| **Admin Operations Center** | `apps/web/src/app/admin/*` | Strictly isolated `AdminShell` layout; hidden from public navbar for ordinary members; guarded by SSR middleware + API `requireAuth` + `requirePermission` (`403 Forbidden` verified). | All `/api/v1/admin/*` endpoints. |

---

## 4. Compatibility & Preservation Notes
- Legacy Vite source (`src/`), `vite.config.ts`, `pages/`, and the two untracked user videos under `src/Public/` remain untouched as the restoration reference.
- All static image imports in ported screens were mapped to compressed WebP assets under `apps/web/public/images/`.
- `MapPlaceholder.tsx` wraps Leaflet `RallyInteractiveMap` with `next/dynamic(..., { ssr: false })` for Next.js 15 static prerendering safety.
