# RALLY Phase 07 — Design Research & Component Matrix

## A. Reference Audit
1. **Admin Dashboard References**:
   - **Finexy Operational Dashboard (User Reference)**: Clear 3-tier hierarchy (context header + action bar, primary performance hero surface + compact secondary cards, structured activity table), generous surface breathing room, and restrained status color usage. *Adapted*: Translated from fintech wallet/green into RALLY Club Pulse (membership health, check-ins, revenue, CRM action queue) using RALLY Ink/Canvas/Paper/Flame tokens.
   - **Studio Admin (`arhamkhnz/next-shadcn-admin-dashboard`)**: Clean collapsible domain sidebar, route-level breadcrumbs, and filterable data tables. *Inspired only*: Adopted 7-domain permission-aware sidebar grouping; rejected generic SaaS blue/slate palette.
   - **Next Shadcn Dashboard Starter (`Kiranism/next-shadcn-dashboard-starter`)**: Responsive shell and summary card grid. *Inspired only*: Adopted mobile drawer navigation pattern.
2. **CRM References**:
   - **Prodex CRM & POS Dashboard (Dribbble)**: Stage-based lead status visibility paired with next follow-up prominence and chronological activity logs. *Adapted*: Lead pipeline + chronological member/lead timeline.
   - **RALLY Internal CRM Spec (`PRODUCT_REQUIREMENTS.md` / `USER_FLOWS.md`)**: Search-first member/lead directory, visibility-scoped notes, and atomic lead-to-member conversion.
   - **UI/UX Pro Max (`fitness club operations CRM analytics admin dashboard`)**: Dense yet scannable operational layout (`density: 8`, `variance: 8`, `motion: 7`), accessible SVG charts with visible data summaries.
3. **Future Phase 08 E-Commerce / POS Preparation References**:
   - **POS Admin Panel Case Study (Behance)**: Fast action bar + branch-scoped inventory/order separation.
   - **QUICKSY E-Commerce Admin (Behance)**: Clean SKU/order status badge hierarchy.
4. **Open-Source Component & Library Research**:

| Source | Component / Pattern | Use Case | License | React 19 / Next 15 Compatibility | Decision |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `@rally/web` UI Kit | `Button`, `Badge`, `StatusBadge`, `Table`, `Modal`, `Drawer`, `PageHeader`, `Feedback` | Core Admin UI primitives | Internal | Verified (React 19.1 / Next 15.3) | **ADOPT** |
| `lucide-react` | Operational & navigation icons | Sidebar, KPIs, CRM actions | ISC | Verified (installed `0.577.0`) | **ADOPT** |
| `gsap` (`useEffect` + `gsap.context`) | Staggered KPI/list reveal & panel transitions | Subtle Admin motion (`prefers-reduced-motion`) | Standard GSAP | Verified (installed `3.15.1`) | **ADOPT** |
| `Bklit UI` / UI Pro Max Chart Spec | Accessible SVG Line/Area & Bar charts | Revenue & Attendance 14-day trends | MIT / Custom SVG | React 19 safe (custom SVG avoids peer-dep conflicts) | **ADAPT** |
| `mapcn` / `leaflet` | Operational branch map markers | Branch Management (`branches` only) | BSD-2 / MIT | `leaflet 1.9.4` already installed | **ADAPT** |
| `21st.dev` / `Kibo UI` / `coss UI` | Timeline & KPI surface composition | Chronological CRM timeline & Club Pulse cards | MIT | Pattern inspiration | **INSPIRE ONLY** |
| `Spline` / `Three.js` | Heavy 3D WebGL scenes | Admin overview | MIT / Proprietary | Adds bundle weight without operational value | **REJECT** |
| `ElevenLabs UI` / `assistant-ui` | Voice / AI Chat | Operations assistant | MIT | No AI/voice backend in Phase 07 scope | **REJECT** |

## B. Reference-to-RALLY Decisions
- **Finexy**: Borrowed asymmetric hero-metric + trend chart + action queue composition; rejected green fintech palette and wallet cards.
- **Spline / Three.js**: Intentionally rejected for Phase 07 `/admin` because operational command centers prioritize sub-second data legibility, keyboard navigation, and zero WebGL overhead (per Priority Order #1–3).
- **UI/UX Pro Max Output**: Persisted to `design-system/rally-admin/MASTER.md`; overridden only where RALLY's canonical tokens (`#FF6A2A` Flame, `#171717` Ink, `#F6F6F5` Canvas, `Archivo`) take precedence.
