# Design System Master File — RALLY Admin (`RALLY CLUB PULSE`)

> **LOGIC:** Single source of truth for the Phase 07 Admin Operations Center (`/admin`).
> Reconciled with `apps/web/src/app/globals.css`, `docs/design/PHASE_07_ART_DIRECTION.md`, `docs/design/PHASE_07_DESIGN_SYSTEM.md`, and `docs/design/PHASE_07_MOTION_SYSTEM.md`.

---

**Project:** RALLY Fitness Club — Admin Operations Center & Internal CRM
**Direction:** RALLY Club Pulse (Operational Command Center)
**Token files:** `tokens.json` · `tokens.css` · `apps/web/src/app/globals.css`
**Design Dials:** Variance 8/10 (Asymmetric Command Hierarchy) | Motion 7/10 (Purposeful GSAP) | Density 8/10 (Scannable Operational Tables & KPIs)

---

## Global Rules

### Color Palette (RALLY Brand Tokens)

| Role | Hex | CSS Variable |
| :--- | :--- | :--- |
| Flame Accent / Primary CTA | `#FF6A2A` | `--color-flame` |
| Flame Hover | `#E85A1C` | `--color-flame-hover` |
| Ink (Sidebar & Structural Anchor) | `#171717` | `--color-ink` |
| Paper (Pure Surface) | `#FFFFFF` | `--color-paper` |
| Canvas (Operational Ground) | `#F6F6F5` | `--color-canvas` |
| Surface (Card) | `#FFFFFF` | `--color-surface` |
| Surface Muted | `#ECECE9` | `--color-surface-muted` |
| Text Secondary | `#525252` | `--color-text-secondary` |
| Text Muted | `#737373` | `--color-text-muted` |
| Success (WCAG AA) | `#15803D` | `--color-success` |
| Warning (WCAG AA) | `#B45309` | `--color-warning` |
| Danger (WCAG AA) | `#B91C1C` | `--color-danger` |
| Info (WCAG AA) | `#1D4ED8` | `--color-info` |

**Color Notes:** Light operational Canvas (`#F6F6F5`) + crisp White surfaces (`#FFFFFF`) + Ink (`#171717`) 7-domain sidebar + restrained Flame (`#FF6A2A`) exclusively for active navigation, primary CTAs, and high-signal highlights.

### Typography

- **Display / Label Font:** `Archivo` (`--font-display`, `--font-archivo`)
- **Body / UI Font:** `Archivo` (`--font-sans`, `--font-archivo`)
- **Tabular / Code Values:** System monospace (`font-mono`) for IDs (`RLY-...`), references (`PAY-...`), and timestamps.

### Motion Language

- **Primary Curve:** `--ease-run: cubic-bezier(0.23, 1, 0.32, 1)` / GSAP `power2.out`
- **Entrance:** Staggered `opacity: 0, y: 8` (`0.28s`, `0.035s` stagger) inside `gsap.context()`
- **Reduced Motion:** Wrapped in `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`
- **3D Policy:** Spline / Three.js intentionally excluded from `/admin` to preserve sub-second operational legibility.
