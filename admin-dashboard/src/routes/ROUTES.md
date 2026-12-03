# routes

Two guards that `app/router.jsx` puts around pages.

- **`ProtectedRoute`** — not signed in? Redirects to `/login` and remembers where you wanted to go.
- **`RoleGuard`** — takes a navigation `item` and shows its page only if `canAccess(user, item)` (see `lib/permissions.js`); otherwise a "You don't have access to this page" message with a link home.

These hide pages from people who should not see them. The real backend must enforce the same rules on every call.
