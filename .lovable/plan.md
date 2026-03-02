

## Admin Dashboard Verification

### Current State

After inspecting the database and codebase, here are the findings:

**Database**: The `user_roles` table exists with proper columns and RLS policies, and the `has_role` security definer function is in place. However, **there are zero admin users** -- only 3 business roles exist. Navigating to `/admin` will immediately redirect to `/dashboard` because the admin check in `AdminLayout.tsx` fails.

**Code issues found in `AdminLayout.tsx`**:
- A local `Button` stub function is defined at the bottom of the file instead of importing the proper `Button` component from `@/components/ui/button`. The `asChild` handling just returns bare children without styling.

### Plan

1. **Create an admin role for an existing user** -- Run a database migration to insert an admin role for one of the existing users (e.g., `50cd3274-e4b9-49c8-a8e5-6fa26d6a1c91`) so the dashboard can actually be accessed and tested.

2. **Fix AdminLayout Button import** -- Replace the local `Button` stub with a proper import from `@/components/ui/button` so the notification bell and other header actions render correctly.

3. **Test end-to-end via browser** -- Navigate to `/auth`, log in with the admin user, then navigate to `/admin` and verify:
   - Overview stats load (users, businesses, revenue, safety signals)
   - User list table renders with search
   - Business management table renders
   - Feature toggles switch on/off
   - Sidebar navigation between all admin sub-pages works

### Technical Details

- The admin check queries `user_roles` where `role = 'admin'` using `.maybeSingle()`. Without an admin row, the layout redirects away.
- `AdminOverview` queries `profiles`, `business_profiles`, `business_bookings`, and `safety_signals` for stats -- all tables exist.
- `AdminUsers` queries `profiles` table -- exists with data.
- `AdminFeatures` is client-side only (no DB), so it will work immediately.
- The `Button` stub at lines 138-144 of `AdminLayout.tsx` needs to be replaced with the shadcn `Button` import.

