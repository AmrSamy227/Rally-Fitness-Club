# RALLY Phase 07 — Admin Design System

## 1. Three-Layer Token Architecture
1. **Primitives** (`apps/web/src/app/globals.css`):
   - `--color-flame: #ff6a2a`, `--color-flame-hover: #e85a1c`, `--color-ink: #171717`, `--color-paper: #ffffff`
   - `--color-canvas: #f6f6f5`, `--color-surface: #ffffff`, `--color-surface-muted: #ecece9`
   - `--font-sans` / `--font-display`: `Archivo`
2. **Semantic Tokens**:
   - Surface hierarchy: Canvas (`#f6f6f5`) -> Card (`#ffffff`, `1px solid rgb(23 23 23 / 0.1)`) -> Muted inset (`#ecece9`).
   - Status tokens: `--color-success` (`#15803d`), `--color-warning` (`#b45309`), `--color-danger` (`#b91c1c`), `--color-info` (`#1d4ed8`).
3. **Component Tokens**:
   - Reuses `@/components/ui` (`Button`, `Badge`, `StatusBadge`, `Table`, `Input`, `Select`, `Textarea`, `Modal`, `Drawer`, `PageHeader`, `Skeleton`, `EmptyState`, `ErrorState`).
   - Adds Admin-specific `AdminShell` (permission-aware 7-domain sidebar + mobile drawer) and accessible SVG `TrendChart` (with visible legend + summary table fallback).

## 2. Layout & Responsive Rules
- Desktop (`lg+`): Fixed 248px Ink (`#171717`) sidebar + scrollable operational canvas (`max-w-7xl`).
- Tablet & Mobile (`< lg`): Collapsible slide-over navigation drawer, stacked KPI grids, `overflow-x-auto` tables, touch-friendly `>= 40px` controls.

## 3. Persisted Design System Files
- Reconciled `design-system/rally-admin/MASTER.md`, `design-system/rally-admin/tokens.css`, and `design-system/rally-admin/tokens.json` to match RALLY's canonical `#FF6A2A` Flame, `#171717` Ink, `#FFFFFF` Paper, `#F6F6F5` Canvas, and `Archivo` typography.
- Sidebar domain `3. Memberships` routes to `/admin/memberships` (`subscriptions:read` / `subscriptions:manage`).
