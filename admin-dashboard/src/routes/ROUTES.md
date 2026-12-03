# routes

Two guards that `app/router.jsx` puts around pages.

- **`ProtectedRoute`** — waits for `GET /account/profile` to say who is signed in. Not signed in, or still on the emailed temporary password (`mustChangePassword`)? Redirects to `/login` (which then shows "Choose your password") and remembers where you wanted to go.
- **`RoleGuard`** — takes a navigation `item` and shows its page only if `canAccess(user, item)` (see `lib/permissions.js`); otherwise a "You don't have access to this page" message with a link home.

These hide pages from people who should not see them. The server enforces the same rules on every call (`403 forbidden_role`).
