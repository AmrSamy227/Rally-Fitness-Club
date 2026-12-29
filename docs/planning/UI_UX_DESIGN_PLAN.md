# RALLY Fitness Club — UI/UX & Design System Plan

> **Skills Applied:** `unslop` (quiet neutral chrome for daily-use dashboards, 4px grid, restrained accent, no decorative glows) + `ui-ux-pro-max` (WCAG 4.5:1 contrast, 44px touch targets, semantic tokens, responsive hierarchy).  
> **Core Goal:** Preserve RALLY's unmistakable athletic identity on the public website while adapting operational workspaces for 8-hour daily usability.

---

## 1. Brand Foundation & Token Refinement

### Preserved Brand Core
- **Logo**: `Wordmark` + RALLY Runner emblem (`public/favicon.png` & vector paths).
- **Primary Brand Accent**: **Flame** `#FF6A2A`
- **Brand Dark**: **Ink** `#171717`
- **Brand Light**: **Paper** `#FFFFFF`
- **Typography**: `Archivo` (variable font, italic stretched display `112%–125%` for marketing headlines and section titles; crisp upright `Archivo` for tables, forms, metrics, and dense operational UI).
- **Signature Motifs**: 18° forward `slant` (reserved for primary CTAs, active tabs, and public section edges `SpeedEdge`) — **avoid tilting tables, data cells, or form inputs**.

### Refined Dashboard & Semantic Tokens (Extending `index.css`)
Keep `--color-flame`, `--color-ink`, and `--color-paper`, and add a quiet **neutral graphite ramp** plus **muted semantic status colors** strictly for portals & admin:

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--surface-canvas` | `#F6F6F5` (Light) / `#111111` (Reception Dark) | Calm app background |
| `--surface-card` | `#FFFFFF` (Light) / `#1A1A1A` (Reception Dark) | Cards, panels, tables |
| `--surface-muted` | `#ECECE9` (Light) / `#242424` (Reception Dark) | Hover states, table headers, subtle badges |
| `--border-hairline` | `rgb(23 23 23 / 0.10)` / `rgb(255 255 255 / 0.10)` | Quiet structural lines |
| `--text-primary` | `#171717` / `#F5F5F4` | Primary copy & KPI figures |
| `--text-secondary` | `#525252` / `#B4B4B4` | Labels, metadata |
| `--status-success` | `#15803D` (bg `#ECFDF5`) | Active, Paid, Access Granted |
| `--status-warning` | `#B45309` (bg `#FFFBEB`) | Expiring Soon, Pending Verification, Low Stock |
| `--status-danger` | `#B91C1C` (bg `#FEF2F2`) | Expired, Suspended, Access Denied, Failed Payment |
| `--status-info` | `#1D4ED8` (bg `#EFF6FF`) | Scheduled, Processing, Trial Lead |

### Spacing, Icons & Typography Rules
- **4px Grid** (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Icons**: Standardize exclusively on **`lucide-react`**, uniform `16px`–`18px` stroke `1.75` inside apps (`20px–24px` in Reception big controls).
- **Tabular Numerals**: Always apply `tabular-nums` to prices (`EGP`), visit counts, dates, phone numbers, and KPI tables.
- **No Slop**: No random gradients, glowing cards, neon borders, emoji labels, or bouncing decorative badges in dashboards.

---

## 2. Role-Adapted Product Experiences

Each surface feels unmistakably **RALLY**, yet is purpose-built for the person using it:

| Surface | Tone & Aesthetic | Primary Device | Key Design Priority |
| :--- | :--- | :--- | :--- |
| **Public Website** `(public)/` | Bold, kinetic, Flame/Ink/Paper editorial, `SpeedEdge`, GSAP `PageTransition` | Mobile & Desktop | Conversion, photography, storytelling |
| **Member Portal** `/portal` | Light clean canvas, crisp Ink type, Flame progress accents, motivating | **Mobile-first** | Instant QR card access, remaining days/visits, 1-tap booking/renewal |
| **Admin & CRM** `/admin` | Quiet neutral light/graphite workspace, high data clarity, hairline borders | **Desktop** | Actionable queues, fast search/filter tables, audit transparency |
| **Reception & POS** `/reception` | **High-contrast Dark (`#111111`)**, huge status feedback banner, zero clutter | **Tablet / Desktop** | Sub-second scan readability, 48px+ touch targets, keyboard-first |
| **Trainer Portal** `/trainer` | Clean schedule-first light workspace, client cards, quick complete button | **Mobile / Tablet** | Today's sessions in 1 glance, fast notes & completion |

---

## 3. Navigation Architecture & Key Layouts

### 3.1 Member Portal (`/portal`)
- **Mobile**: Bottom tab bar (≤5 items: `Home`, `Card`, `Book`, `Orders`, `Account`).
- **Desktop**: Compact left rail + single-column/2-column content.
- **Digital Membership Card (`/portal/card`)**: High-contrast Ink/Flame card displaying member photo, name, `RLY-2026-XXXXX`, plan badge, validity window, crisp white-backed QR code + barcode (maximum scan reliability), brightness hint, and `Rotate Credential` security action.

### 3.2 Reception Workspace (`/reception`)
- **Top Bar**: Branch indicator, Shift staff name, Mode toggle (`Check-In Scanner` | `Quick POS`), Live counter (`Today's Check-Ins`).
- **Split Screen**:
  - **Left (60%)**: Large always-focused scanner input (supports USB QR/barcode guns + optional camera button) + instant manual lookup + **Full-Width Decision Banner** (solid green `ACCESS GRANTED`, amber `ALREADY CHECKED IN — no extra debit`, or solid red `DENIED: <REASON>`), member photo, plan, expiry, visits remaining, and `Check Out` / `Renew` action (allowing legitimate re-entry after checkout).
  - **Right (40%)**: Live shift feed (Realtime updates) showing recent granted & denied attempts with timestamps.

### 3.3 Trainer Portal (`/trainer`)
- **Tabs**: `Today` (agenda timeline with 1-tap `Complete` / `No-Show`), `My Clients` (assigned members only with remaining PT sessions & notes — zero payment fields), `Classes` (own led classes & attendance check), `Availability` (weekly slot grid).

### 3.4 Admin Dashboard (`/admin`) — Grouped Sidebar
Avoid a flat list; group cleanly into **7 collapsible domains** (with the header branch switcher listing **only actual operational `branches`**, never proposed `marketing_locations`):
1. **Overview**: Dashboard (`/admin`)
2. **People & Access**: Members · Reception · Attendance · Access Logs
3. **Memberships**: Plans & Benefits · Subscriptions · Promotions
4. **Training**: Trainers · PT Packages · PT Sessions · Classes & Bookings
5. **CRM & Growth**: Leads Pipeline · Member Segments · Follow-Ups · Marketing Locations
6. **Store & POS**: Products · Categories · Inventory · Orders · POS
7. **Finance & System**: Payments · Reports · Notifications · Staff & Roles (Multi-Role + Overrides) · Settings (Policies) · Audit Logs

### 3.5 Admin Overview Layout (Real DB Queries Only)
- **Row 1 — 4 Operational KPI Strip**: Active Members · Today's Check-Ins · Pending Manual Payments · Revenue (MTD, segmented tooltip).
- **Row 2 — Action Queues (Not Just Charts!)**:
  - Left: *Needs Attention* list (manual transfers awaiting approval, expiring ≤7d, low-stock SKUs, overdue CRM follow-ups).
  - Right: *Attendance Trend (7/30 days)* clean minimal bar/line chart (legend + accessible tooltips).
- **Row 3 — Recent Operational Activity**: Check-ins, completed payments, new orders, trainer assignments.

### 3.6 Unified Data Table Standard
Every operational table includes: debounced search, domain filter chips, column sort, server-side pagination, visible row count, bulk actions where safe, CSV export (authorized roles), thoughtful **empty state**, **skeleton loading rows**, and inline **error retry**.

### 3.7 Demo / Sandbox Visual Signifier
Whenever `NEXT_PUBLIC_DEMO_MODE=true` or `is_simulated=true`, render a calm, non-intrusive pill badge `DEMO SANDBOX` beside checkout payment options, reports, and seeded orders so portfolio visitors immediately distinguish simulated operations from live transactions.

---

## 4. Motion & Interaction Guidelines
- **Public site**: Keep RALLY's existing `Preloader` (first visit only), GSAP `PageTransition` (SVG mask reveal), `SpeedEdge`, and `TrainerCarousel`.
- **Portals & Admin**: Snappy, restrained transitions only (`120–180ms`, `cubic-bezier(0.23, 1, 0.32, 1)`), zero heavy page-wipe preloaders inside Reception/Admin/POS so staff stay fast.
- Honor `prefers-reduced-motion: reduce` globally.
