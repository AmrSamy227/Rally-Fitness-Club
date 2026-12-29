# RALLY Fitness Club — Phase 01 Implementation Log

> **Branch:** `phase-01/foundation-nextjs-migration` (branched from `main` at `a369d46`)  
> **Phase 00 Commit:** `67fb10f` (`docs: lock Phase 00 architecture and planning package`)  
> **Completed:** 2026-12-30  
> **Tooling:** Node `v26.13.0` · npm `11.12.1` · pnpm `12.23.0` · Python `3.15.2` (Pillow `13.0.0`)

---

## Checkpoint 01 — Safety & Baseline ✅

- **Preserved Untracked User Files:** `src/Public/249b-6c7f-4b2d-8d69-6e202409e07b.webm`, `src/Public/gemini_generated_video_252edc0d.mp4` (untouched).
- **Existing Deployment Config (`vercel.json`):** Untouched (`framework: "vite"`, `buildCommand: "NODE_OPTIONS=--max-old-space-size=4096 npm run build"`, `outputDirectory: "dist"`).
- **Legacy Vite Baseline Build:** `vite build` passed in **4.36s** (`2342 modules`). Re-verified after Phase 01 changes: **passed in 1.27s** (`2342 modules`, exit 0).
- **Existing Image Inventory:** `src/Public/images/` contains **70 files** totaling **70.18 MB** (originals preserved).
- **Environment / Config Names Recorded (no secrets):** `vercel.json` (`framework`, `buildCommand`, `outputDirectory`, `rewrites`), no `.env` files present in repo root.
- **Visual Baseline Screenshots Captured** (Headless Chrome via CDP, `localStorage['rally-preloader-seen']='1'`, **0 console errors**, **0 horizontal overflow**):
  - `docs/implementation/screenshots/baseline/home-desktop-1440x900.png`
  - `docs/implementation/screenshots/baseline/home-mobile-390x844.png`
  - `docs/implementation/screenshots/baseline/locations-desktop-1440x900.png`
  - `docs/implementation/screenshots/baseline/locations-mobile-390x844.png`
- **Baseline Finding:** On mobile `/#/locations`, Leaflet zoom controls (`z-[400]`) overlapped the sticky `MobileBar` (`z-30`). Fixed in `apps/web` via `isolate` stacking context on the map wrapper.

---

## Checkpoint 02 — pnpm Monorepo Foundation ✅

- Created `pnpm-workspace.yaml` and `tsconfig.base.json` (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- Updated root `package.json` keeping legacy Vite dependencies & scripts intact and adding `packageManager: "pnpm@12.23.0"`, `dev:legacy`, `build:legacy`, `preview:legacy`, `dev:web`, `build:web`, `start:web`, `typecheck`, `lint`, `check:all`.
- Updated `.gitignore` for `.next`, `apps/web/.next`, `apps/*/dist`, `packages/*/dist`, `*.tsbuildinfo`.
- Created workspace packages:
  - `packages/shared` (`@rally/shared`): enums, RBAC permission resolution (`DENY`-wins), Egyptian mobile & EGP & lead inquiry Zod validators, shared error helpers.
  - `apps/api` (`@rally/api`): reserved Phase 02 modular monolith boundary only (`README.md`, `package.json`, `tsconfig.json`, empty `src/index.ts`).
  - `apps/web` (`@rally/web`): Next.js 15 (`15.5.31`) App Router + React 19 + Tailwind CSS v4 + ESLint (`@rally/shared: workspace:*`).
- `pnpm install` completed with exit 0 (isolated React 18 root for legacy Vite + React 19 in `apps/web`).

---

## Checkpoint 03 — RALLY Design System ✅

- Extended `apps/web/src/app/globals.css` with Tailwind v4 `@theme` tokens:
  - Public brand palette: Flame `#FF6A2A`, Flame Hover `#E85A1C`, Ink `#171717`, Paper `#FFFFFF`, `tone-ink` / `tone-paper` / `tone-flame` (`--outline-fill: #FFFFFF` on flame ground), `type-display`, `type-label`, `type-outline`, `slant` (`-18deg`), `.rally-dark-map`.
  - Operational neutral & dark reception ramp: Canvas `#F6F6F5`, Surface `#FFFFFF`, Graphite `#111111`, WCAG AA semantic status tokens (`success`, `warning`, `danger`, `info`).
- Built **15 reusable UI primitives** in `apps/web/src/components/ui/`: `Button` (slanted public + flat operational variants), `IconButton`, `FormField`, `Input`/`Textarea`/`Select`, `Checkbox`/`Radio`, `Badge`/`StatusBadge`/`DemoBadge`, `Avatar`, `Tooltip`, `Dropdown`, `Modal`/`Drawer`, `Tabs`, `Skeleton`/`EmptyState`/`ErrorState`, `Breadcrumbs`/`PageHeader`, `Table`/`Pagination`/`DataTable<T>`.
- Built interactive showcase route **`/design-system`** (`apps/web/src/app/design-system/page.tsx`) showing color tokens, typography scale, portal surface grammar (Public Ink/Flame, Member Canvas, Admin Precision, Reception Dark), and all 15 primitives — **zero fake KPI dashboards**.

---

## Checkpoint 04 — Next.js Foundation & Pilot Migration ✅

- Root shell files: `layout.tsx` (`Archivo` variable font with `axes: ['wdth']`), `loading.tsx`, `not-found.tsx`, `error.tsx`.
- Shared brand & site shell components migrated to `apps/web/src/components/`:
  - `brand/`: `Wordmark`, `SpeedEdge`, `Section`, `Reveal`, `SectionHeading`, `BrandButton`, `Grainient` (WebGL2 + CSS).
  - `site/`: `Preloader` (SSR-safe `localStorage` inside `useEffect`, plays `/Logo Preloader.webm`), `PageTransition` (GSAP + `CustomEase "hop"` SVG mask reveal + directional speed trails + Next.js `router.push`), `Header`, `ClubMenu`, `MobileMenu`, `MobileBar`, `Footer` (WebP backgrounds, white text, 3-day pass card, App Store/Google Play badges, custom mobile order).
  - `map/`: `RallyInteractiveMapClient` (Leaflet + OpenStreetMap `.rally-dark-map`, RALLY runner pins, `isolate` z-index fix) + `RallyInteractiveMap` (`next/dynamic` `ssr: false` with `Skeleton` fallback).
  - `trainers/`: `TrainerCarousel` (GSAP mobile swipe carousel + transparent WebP cutouts).
- **Pilot Route 1 — `/` (`(public)/page.tsx`):** Full 11-section home page (`Hero`, `About`, `Training`, `Why`, `Facilities`, `Classes`, `TrainersSection`, `Stories`, `Membership` with `TermSwitch`, `Join` validated client-side via `@rally/shared` `leadInquirySchema`/`normalizeEgyptianMobile`, `Contact` with `RallyInteractiveMap`).
- **Pilot Route 2 — `/locations` (`(public)/locations/page.tsx`):** Interactive Leaflet map, region filter, search input, location detail card, and 2-location compare backed by canonical `marketingLocations` (`zayed-october` slug, `locationStatus` badges per Decision D3).
- **Stubbed Public Nav Routes (zero 404s):** `/classes`, `/memberships`, `/offers`, `/nutrition`, `/shop`, `/trainers`, `/facilities`, `/community`, `/reviews`, `/contact` via `MigrationRouteStub`. Full migration of these secondary pages remains queued incrementally while legacy Vite stays intact.

---

## Checkpoint 05 — Asset & Performance Optimization ✅

- Converted **69 images** from `src/Public/images/` into WebP inside `apps/web/public/images/` (originals untouched):
  - **69.63 MB → 4.58 MB (-93.4% reduction)** (e.g. `Hana.png`: 5,466 KB → 82 KB, -99%).
- Copied `favicon.png`, `favicon.svg`, `logo.png`, and `Logo Preloader.webm` to `apps/web/public/`.

---

## Checkpoint 06 — Verification & Visual Parity ✅

- **Typecheck (`pnpm typecheck`):** Exit 0 across `@rally/shared`, `@rally/api`, `@rally/web`.
- **Lint (`pnpm lint`):** Exit 0 across `@rally/shared`, `@rally/api`, `@rally/web` (ESLint clean).
- **Next.js Production Build (`pnpm build:web`):** Exit 0, **16/16 static pages generated**:
  - `/` (`30.4 kB` / `229 kB` First Load JS)
  - `/locations` (`5.22 kB` / `201 kB` First Load JS)
  - `/design-system` (`7.13 kB` / `126 kB` First Load JS)
  - All 10 stub routes (`689 B` / `145 kB` First Load JS)
- **Legacy Vite Build (`NODE_OPTIONS=--max-old-space-size=4096 npm run build`):** Exit 0 (`2342 modules`, `1.27s`).
- **HTTP Route Audit (`next start -p 3005`):** All **13/13** public + design-system routes returned **HTTP 200**.
- **Headless Chrome CDP Verification & Screenshots (`docs/implementation/screenshots/nextjs/`):**
  - `CONSOLE_ERRORS_COUNT=0` (zero console or hydration errors).
  - `overflowX=false` across all 6 viewport captures (`1440×900` desktop & `390×844` mobile for `/`, `/locations`, `/design-system`).
- **Visual Defects Caught & Fixed During Inspection:**
  1. `Hero.tsx` missing `tone-ink` left `Join Rally` button background (`bg-mark`) transparent on `/` desktop & mobile → fixed by adding `tone-ink bg-ground` to Hero `<section>`.
  2. `DesignSystemClient.tsx` `tone-ink` / `tone-flame` preview cards missing `bg-ground` caused low-contrast text on `/design-system` → fixed by adding `bg-ground` to all 4 preview containers.
  3. `LocationsClient.tsx` developer-facing `"Decision D3 applied..."` note replaced with visitor-friendly copy, and `View Memberships` tightened to `Join Here` so all 3 action buttons align on a single desktop row.
- **Confirmed Baseline Improvement:** On mobile `/locations` (`390×844`), `isolate` on the Leaflet map wrapper prevents Leaflet zoom controls (`z-[400]`) from colliding with the sticky `MobileBar` (`z-30`).
- **Side-by-Side Visual Comparison Verdict:** `/` (desktop & mobile), `/locations` (desktop & mobile — improved z-index), and `/design-system` (desktop & mobile) re-captured after fixes and visually confirmed clean via `read_file`.
