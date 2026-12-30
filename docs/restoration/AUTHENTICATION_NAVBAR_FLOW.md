# RALLY Fitness Club — Authentication-Aware Navbar & Admin Isolation Flow

**Components:** `apps/web/src/components/site/Header.tsx`, `ProfileMenu.tsx`, `MobileMenu.tsx`  
**Auth Provider:** Supabase Auth (`@supabase/ssr` + `@supabase/supabase-js`) + Express API RBAC (`GET /api/v1/auth/me`)

---

## 1. Navbar States

### A. Logged-Out Visitor
- **Desktop (`Header.tsx` + `ProfileMenu.tsx`)**: Preserves original RALLY public navigation (`The club`, `Classes`, `Membership`, `Nutrition`, `Offers`, `Shop`, `Contact`) with **`Sign In`** (`/auth/login`) and **`Join Rally`** (`/#join`). No profile dropdown and no admin/staff links appear.
- **Mobile (`MobileMenu.tsx`)**: Renders `Join Rally`, `Sign In`, and `WhatsApp`.

### B. Authenticated Ordinary Member (`!staff || staff.status !== 'ACTIVE'`)
- **Desktop**: Right cluster displays avatar initials chip (`EP`), member display name (`fullName`), and chevron opening an accessible `role="menu"` dropdown containing:
  - Header: Display name, email, and `memberNumber` (e.g. `RLY-E2E-9001`).
  - `Member Portal` (`/portal`)
  - `Digital Pass & Attendance` (`/portal?tab=card`)
  - `PT & Sessions` (`/portal?tab=pt`)
  - `Account Settings` (`/portal?tab=profile`)
  - `Sign Out` (clears Supabase session and redirects to `/`)
- **Strict Isolation**: `Staff / Admin Center` is **NOT rendered** for ordinary members.
- **Mobile (`MobileMenu.tsx`)**: Shows `Member Portal`, `Sign Out`, and `WhatsApp`.

### C. Authenticated Active Staff (`me.staff?.status === 'ACTIVE'`)
- Same `ProfileMenu` dropdown with one additional role-gated link: **`Staff / Admin Center`** (`/admin`), strictly separated below a divider.

---

## 2. Session Persistence & Live Profile Sync
- `useSiteAuth()` subscribes to `supabase.auth.onAuthStateChange` so login, logout, and token refreshes stay synchronized across every public page (`/`, `/classes`, `/memberships`, etc.) and `/portal`.
- When a member updates their profile in `/portal?tab=profile` (`PATCH /api/v1/members/me`), `PortalClient.tsx` dispatches `window.dispatchEvent(new Event('rally:profile-updated'))`, causing `ProfileMenu.tsx` to re-sync immediately without a full page reload.
- `Escape` and outside-click close the dropdown cleanly.

---

## 3. Server-Side Admin Isolation (Verified)
Hiding links in the navbar is purely UX — real security is enforced on the server and API:
1. **Next.js SSR Middleware & `/admin/layout.tsx`**: Unauthenticated requests to `/admin` redirect to `/auth/login?next=%2Fadmin`. Authenticated ordinary members see `"Admin Access Restricted — Staff account required to access the Admin Operations Center."` with zero admin sidebar or dashboard data.
2. **Express API RBAC (`requireAuth` + `requirePermission`)**: Every `/api/v1/admin/*` route verifies the Supabase JWT via JWKS, ignores `user_metadata` role claims, checks live database `staff_profiles` status, and enforces role/permission/branch scopes.
3. **Verified Live Test**: Requesting `GET /api/v1/admin/overview` with an authenticated ordinary member JWT returned **`403 Forbidden`** (`{"error":{"code":"FORBIDDEN","message":"Staff access is required."}}`).
4. **Key Hygiene**: `SUPABASE_SECRET_KEY` is strictly server-side (`apps/api` and CLI scripts only) and never exposed in browser bundles or `NEXT_PUBLIC_*` env vars.
