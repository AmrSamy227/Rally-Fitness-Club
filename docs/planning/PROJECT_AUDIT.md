# RALLY Fitness Club — Project & Workspace Audit

> **Status:** Discovery Complete (Phase 00) — No existing source code modified.  
> **Repository:** `AmrSamy227/Rally-Fitness-Club` (`d:\amr\Rally`)  
> **Date:** 2026-12-30

---

## 1. Executive Summary

RALLY Fitness Club is currently a **frontend-only marketing & demo e-commerce SPA** built with **Vite 8.3.7, React 18.3.1, TypeScript 5.9.3, and Tailwind CSS v4**. It has a strong, recognizable visual identity (`#FF6A2A` Flame, `#171717` Ink, `#FFFFFF` Paper, italic `Archivo` typography, 18° forward `slant`, custom `Wordmark`, and `SpeedEdge` transitions), 15 routed screens, rich demo data, and a working Vercel deployment (`vercel.json`).

It currently has **no backend server, no relational database, no authentication/authorization, no real payment processing, no persistent operational state, no internal portals (Member, Admin, Reception, Trainer, CRM, Inventory/POS), and no automated test suite**.

---

## 2. Current Technology Stack (Verified)

| Layer | Current Implementation | Notes & Findings |
| :--- | :--- | :--- |
| Build Tool | `vite@8.3.7` + `@vitejs/plugin-react@6.1.1` | Requires `NODE_OPTIONS=--max-old-space-size=4096` due to 60+ bundled local images. |
| UI Library | `react@18.3.1`, `react-dom@18.3.1` | `@types/react@19.3.4` mismatch in `devDependencies` (major version ahead of `react@18`). |
| Styling | `tailwindcss@4.3.1` (`@tailwindcss/vite`) | Custom palette locks out default Tailwind colors (`--color-*: initial`). Only `flame`, `ink`, `paper` exist. |
| Animation | `framer-motion@11.18.2`, `gsap@^3.15.1` | Powers `Preloader`, `PageTransition` (SVG mask reveal + `CustomEase "hop"`), `TrainerCarousel`, `SpeedEdge`. |
| Icons | `lucide-react@0.577.0`, `@radix-ui/react-icons@1.3.2` | Consolidate on `lucide-react` in the platform phase. |
| Maps | `leaflet@^1.9.4` + `@types/leaflet` | Real interactive OpenStreetMap dark-filtered map (`RallyInteractiveMap.tsx`). |
| Routing | Custom hash router (`src/aEDT1YvisbMJwvqQ2wiSU9.design/index.tsx`) | `react-router-dom@7.18.7` is installed in `package.json` but **unused**. |
| Dates / Utils | `date-fns@4.1.0`, `tailwind-merge@2.6.1` | Useful in target platform as well. |
| Analytics | `@vercel/analytics` | Mounted in `src/main.tsx`. |
| Deployment | Vercel (`vercel.json`) | `framework: "vite"`, `outputDirectory: "dist"`, SPA fallback rewrite. |
| Backend / DB / Auth | **None** | Pure client-side state & static TS arrays. |
| Testing / Typecheck | **None** | Missing root `tsconfig.json`; `npx tsc --noEmit` prints help text instead of checking code. |

---

## 3. Existing Repository Structure & Route Inventory

The codebase reflects an export from Magic Patterns expanded incrementally with custom screens and assets:

### 3.1 Existing Routes (Hash-based `#/page/id`)

| Route | Component / Source Directory | Current State | Platform Target |
| :--- | :--- | :--- | :--- |
| `#/` | `src/qDVmPDss5fST7pDRVtPd2y.screen` (`Landing`) | Complete UI; hardcoded data; GSAP trainer carousel, interactive map | Migrate to `apps/web/app/(public)/page.tsx` backed by API |
| `#/locations` | `src/gdHWbetaiyJYeTL57sSv5w.screen` (`OurLocations`) | Interactive Leaflet dark map + branch comparison (proposed areas) | Migrate to `/locations` (DB-backed branch/facility metadata) |
| `#/memberships` | `src/kMoHY6fUuGYUwT5U6qZURy.screen` (`Memberships`) | Pace/Stride/Sprint tiers, `TermSwitch`, benefits, add-ons (demo) | Migrate to `/memberships` connected to Membership Engine & Checkout |
| `#/offers` | `src/kaLTyMYZi3oQhz7kPEZVnx.screen` (`OffersAndDeals`) | Demo offers, promo codes, countdowns | Migrate to `/offers` backed by Promotions module |
| `#/classes` | `src/wPhq3EmxZ6Q4qG1Ynjt8ds.screen` (`Classes`) | Filterable demo weekly schedule (Sat–Fri) | Migrate to `/classes` backed by Classes & Booking API |
| `#/facilities` | `src/n83dV9fnfLgq2croktnEW8.screen` (`Facilities`) | Hardcoded facility spaces | Migrate to `/facilities` |
| `#/trainers` | `src/sDgrXYfAQbFTgNT9NCqevy.screen` (`Trainers`) | 5 placeholder coaches | Migrate to `/trainers` backed by Trainer profiles |
| `#/trainers/:id` | `src/niEXpgVH3kjWj5khoCL2Qi.screen` (`TrainerProfile`) | Individual coach view | Migrate to `/trainers/[slug]` |
| `#/nutrition` | `src/pages/Nutrition.tsx` | 3 nutrition coaches, accordion programs, Smart Meal Planner | Migrate to `/nutrition` (keep planner client-side + link to PT/CRM inquiries) |
| `#/community` | `src/pages/Community.tsx` | Club life, events, editorial demo stories | Migrate to `/community` (informational demo content -> CMS/API later) |
| `#/reviews` | `src/fL6syps2jqp3FkZKNWEuWv.screen` (`ReviewsAndStories`) | Demo reviews & transformation stories | Migrate to `/reviews` |
| `#/shop` | `src/qGau2obt1ZvZ1Z4D8L8Mhi.screen` (`Shop`) | 54+ products, category/collection filters, wishlist, search | Migrate to `/shop` backed by Store & Inventory API |
| `#/product/:id` | `src/nNSDuifquA48oyL12zSEUh.screen` (`Product`) | PDP with variants, swatches, stock display | Migrate to `/shop/products/[slug]` |
| `#/cart` | `src/bmbg3JiSULJotQZ5PP56Mx.screen` (`CartAndCheckout`) | `localStorage` cart + demo pickup form (no real payment) | Migrate to `/cart` & `/checkout` backed by Orders + Payments |
| `#/contact` | `src/gtHHJqPmbGyPfcRp3HvHFZ.screen` (`ContactAndJoin`) | Inquiry form (`name`, `phone`, `goal`, `time`, `branch`) with no submit persistence | Connect form directly to CRM Lead creation API |

### 3.2 Existing Client Data & State Modules

- **Club & Contact**: `src/shared/data/club.ts` (real WhatsApp/phone `+201149935973` and email `amrsamihst@gmail.com`, placeholder social URLs).
- **Memberships & Benefits**: `src/shared/data/plans.ts`, `src/shared/data/benefits.ts`, `src/shared/data/term.ts` (Pace EGP 900/mo, Stride EGP 1,400/mo, Sprint EGP 2,400/mo — **all hardcoded demo prices**).
- **Locations**: `src/shared/data/branches.ts` and `src/shared/data/locations.ts` (duplicated source of truth; **ID mismatch discovered**: `'zayed-october'` vs `'sheikh-zayed-october'`).
- **Training & Schedule**: `src/shared/data/trainers.ts`, `coaching.ts`, `facilities.ts`, `schedule.ts`, `training.ts`, `hours.ts`.
- **Marketing & Community**: `src/shared/data/offers.ts`, `reviews.ts`, `stories.ts`, `community.ts`, `nutrition.ts`, `inquiry.ts` (includes solid Egyptian mobile regex validator `01[0125]\d{8}` supporting Arabic digits).
- **Shop**: `src/shared/shop/data/` (`apparel.ts`, `bags.ts`, `equipment.ts`, `lifestyle.ts`, `nutrition.ts`, `categories.ts`, `collections.ts`, empty `drinks.ts`/`snacks.ts` stubs), `src/shared/shop/store.ts` (`useSyncExternalStore` + `localStorage` key `rally-shop`).
- **Shared Kit**: `src/shared/kit/` (`Button`, `DragTrack`, `Grainient`, `Reveal`, `Section`, `SectionHeading`, `SpeedEdge`, `Wordmark`, `join.ts`, `scroll.ts`, `useCarouselGesture.ts`, `useInView.ts`).
- **Site Shell**: `src/shared/site/` (`Header`, `ClubMenu`, `MobileMenu` with WebGL2 `Grainient`, `MobileBar`, `Footer`, `Page`, `Site`, `Preloader` with `localStorage` first-visit gate, `PageTransition` with GSAP SVG mask reveal).

---

## 4. Technical Debt, Incomplete Work & Bugs Found

| Severity | Finding | Location | Action in Target Platform |
| :--- | :--- | :--- | :--- |
| High | **Zero-byte dead files** left from earlier reorganization | `src/pages/Shop.tsx`, `src/shared/data/shop.ts` | Remove during Phase 01 cleanup. |
| High | **Duplicate branch data with mismatched IDs** (`zayed-october` vs `sheikh-zayed-october`) | `src/shared/data/branches.ts` vs `src/shared/data/locations.ts` | Unify into single PostgreSQL `branches` table & shared DTO. |
| High | **No `tsconfig.json`** — no strict static type checking | Repo root | Add strict `tsconfig.json` per app/package in monorepo. |
| Medium | **React/types major mismatch** (`react@18.3.1` vs `@types/react@19.3.4`) | `package.json` | Align `@types/react` and `@types/react-dom` with React version used in `apps/web`. |
| Medium | **Unused dependency** (`react-router-dom@7.18.7`) | `package.json` | Remove when migrating to Next.js App Router (or adopt if staying on Vite). |
| Medium | **Large static media committed inside `src/Public/`** (causing Vite build heap pressure + ~5.6 MB `Hana.png` + large 1.5–2.9 MB JPEGs + 4.5 MB `Logo Preloader.webm` + untracked videos/screenshots) | `src/Public/` | Convert images to WebP/AVIF, move to `public/` or Supabase Storage/CDN, serve optimized via Next.js `<Image>`. |
| Medium | **External CDN dependency** (`cdn.magicpatterns.com`) for several trainer & community images | `trainers.ts`, `community.ts` | Re-host owned/licensed final assets in Supabase Storage so links cannot break. |
| Medium | **Magic Patterns hashed folder names** hurt discoverability | `src/*.screen/`, `src/aEDT1YvisbMJwvqQ2wiSU9.design/` | Refactor to semantic feature modules in Phase 01. |
| Low | **Hardcoded color suppression** (`--color-*: initial`) disabled `text-white`/`bg-white` | `src/aEDT1YvisbMJwvqQ2wiSU9.design/index.css` | Extend `@theme` carefully with neutral graphite ramp + semantic status tokens (success, warning, danger, info) for operational dashboards. |
| Low | **Client-only inquiry & checkout forms** discard submissions after showing confirmation | `InquiryForm.tsx`, `CartAndCheckout` | Wire to CRM Lead API and Orders/Payments API. |

---

## 5. Brand & UI/UX Audit

### Strengths to Preserve
- **Unmistakable Brand Palette**: `#FF6A2A` (Flame), `#171717` (Ink), `#FFFFFF` (Paper).
- **Signature Visual Motif**: 18° forward `slant` applied coherently across buttons, underlines, pins, `SpeedEdge` section transitions, and typography.
- **Strong Display Typography**: `Archivo` variable font with stretched width (`112%–125%`) and italic weight creates authentic athletic momentum.
- **Distinctive Motion Assets**: First-visit `Preloader`, GSAP SVG mask-reveal `PageTransition` with `CustomEase("hop")`, `Grainient` mobile menu background, and GSAP trainer carousel.
- **Custom Map Experience**: Real OpenStreetMap tiles styled dark charcoal with RALLY runner emblem pins.

### Gaps & Opportunities for Platform Expansion
- **Dashboard Readiness**: Flame (`#FF6A2A`) works brilliantly on a marketing hero and CTAs, but full orange surfaces cause eye fatigue for receptionists, admins, and CRM staff working 8-hour shifts. Operational workspaces must adopt **neutral graphite/light-paper surfaces** with `#FF6A2A` reserved strictly for primary actions, active indicators, and key highlights.
- **Missing Semantic Tokens**: Statuses like `Active`, `Expiring Soon`, `Expired`, `Suspended`, `Pending Payment`, `Low Stock`, and `Access Denied` require muted, accessible semantic colors (emerald, amber, red, slate/blue) with >= 4.5:1 contrast.
- **Accessibility**: Standardize `aria-label` coverage on icon-only controls, ensure `44×44px` minimum touch targets (especially in Reception & mobile nav), ensure keyboard-navigable modals/drawers/tables, and keep visible focus rings.
- **Data Integrity Clarity**: Currently demo/placeholder labels appear informally in text; the platform should introduce a consistent, subtle `[DEMO SANDBOX]` indicator on simulated payments and seed records.

---

## 6. Workspace Skills Audit (Verified)

Only actually present, inspected skills are listed below:

### Project Workspace Skills (`d:\amr\Rally\.agent\skills\`)
| Skill / Folder | Status | Application in This Project |
| :--- | :--- | :--- |
| **`unslop`** (`SKILL.md` inspected) | Active & Read | Guides dashboard/portal restraint: 4px spacing grid, quiet neutral chrome for daily-use apps, keeping `#FF6A2A` as a focused accent, eliminating decorative glows/clutter, uniform icon sizing (`lucide-react`, 16–18px). |
| `anthrobic-skills-main`, `impeccable-main`, `taste-skill`, `ui-ux-pro-max-skill-main` | Present in repo | Reference archives (excluded from Git via `.gitignore` zips). |

### Installed Environment Skills
| Skill | Relevance & Planned Application |
| :--- | :--- |
| **`supabase`** | Auth JWT handling, avoiding `user_metadata` for authorization, `app_metadata` usage, RLS policy rules (`TO authenticated`, `WITH CHECK`, `SECURITY INVOKER`), Storage bucket security. |
| **`supabase-postgres-best-practices`** | Indexing foreign keys, partial indexes for active subscriptions/open check-ins, connection pooling (PgBouncer), row-level locking (`SELECT ... FOR UPDATE`), preventing bloat. |
| **`ui-ux-pro-max`** (`SKILL.md` inspected) | Accessibility-first rules (contrast 4.5:1, 44px tap targets, focus rings, semantic HTML), responsive breakpoints, typography rhythm, chart legend/tooltip clarity. |
| **`frontend-design` / `design-taste-frontend` / `responsive-design` / `web-design-guidelines`** | Maintaining distinctive RALLY character across all portals while enforcing responsive layouts and Web Interface Guidelines. |
| **`create-a-backend` / `auth` / `deployments-cicd` / `env-vars`** | Modular backend boundaries, env separation across Vercel / Render / Supabase, secure auth session patterns. |
| **`react-best-practices`** | Avoiding waterfalls, optimizing bundle sizes (replacing giant uncompressed images), clean Server vs Client Component split. |
| **`verification` / `a11y-debugging` / `chrome-devtools` / `debug-optimize-lcp`** | End-to-end visual, performance, LCP, and accessibility testing once implementation begins. |
