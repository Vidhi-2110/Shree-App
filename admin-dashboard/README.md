# Shree Admin

The admin dashboard for the Shree AI companion app. React + Vite + Tailwind v4, with react-router, react-query, axios, recharts and lucide-react.
It talks to the Shree admin API (`/admin/v1`). A mock mode answers every screen from sample data, for building screens without a backend.
How the panel and the API fit together: **[BACKEND_INTEGRATION.md](BACKEND_INTEGRATION.md)**.

## Run it

```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run build      # production build into dist/
```

### Against the real admin API (the default)

`npm run dev` forwards `/admin/v1` to `VITE_PROXY_TARGET` (default `http://127.0.0.1:8001`, the admin API from
`docker compose --profile app up` in the backend repo). The browser sees one address, so the session cookie works.
Sign in with an admin account the backend created (an owner bootstraps the first one; everyone else is invited from the Team page).

In production, serve `dist/` and send `/admin/v1` to the admin API **from the same address** (a reverse proxy). The session
cookie is HttpOnly with `Path=/admin/v1`, so a panel on a different address would not be signed in.

### Mock mode

Set `VITE_USE_MOCK=true` in `.env`. Every call is answered from `src/lib/mock` after a short delay. Sign in with any team email
from `src/lib/mock/data/team.json` (for example `admin@example.com`) and the password `ChangeMe-12345`; the 6-digit code is
shown on screen. **A build refuses mock mode** (`vite.config.js`): it has no sign-in check, so it must never be deployed.

| Variable | Meaning |
| --- | --- |
| `VITE_USE_MOCK` | `false` (default): call the admin API. `true`: answer from the sample data (dev only) |
| `VITE_API_URL` | Where the browser finds the admin API. Keep `/admin/v1` (same address as the panel) |
| `VITE_PROXY_TARGET` | Dev only: where `npm run dev` forwards `/admin/v1` |

Only `VITE_` values reach the browser, so never put a secret in `.env`.

Each feature's `api.js` is the only place that talks to the backend. It wraps a function in `mock.js` with the real axios call,
and an adapter that turns the server's answer into the shape the screens use:

```js
export const getTeam = () => call(() => mock.getTeam(), () => api.get('/team'), (d) => d.items.map(toMember))
```

The server answers `{ status, message, data }`; `call` passes `data` (and `message`) to the adapter. On an error it throws an
`ApiError` with the server's `code`, `message` and per-field errors.

## Sign-in and session

- Email and password, then a 6-digit code emailed for 5 minutes. Five failures lock the account for 15 minutes.
- The server sets an HttpOnly session cookie; the browser never sees a token. Changes also send the `X-CSRF-Token` header,
  kept in memory only. Nothing about the session is in `localStorage`.
- Invited or reset people get a **temporary password** (shown once to the owner, valid 48 hours). After signing in with it they
  must choose their own password before anything else works.
- Signed out after 30 idle minutes (the server also ends a session after 12 hours), or when the server says the session is over.

## Folder map

```
src/
  app/             App, providers (query client, router, auth) and the route table
  config/          navigation.js (sidebar + routes), permissions.js, constants.js, filters.js, audit.js
  context/         AuthContext: who is signed in, sign-in steps, idle timeout; FiltersContext: the market and dates, shared by every screen
  routes/          ProtectedRoute (signed in?) and RoleGuard (may this role open the page?)
  components/
    ui/            Card, Table, Modal, Button, Input, FilterBar, QueryBoundary, ErrorState, EmptyState, Loader ...
    charts/        small shared chart pieces
    layout/        DashboardLayout, Sidebar, Topbar
  lib/             api.js (axios + call()), adapt.js (server shape -> screen shape), permissions.js, format.js, file.js, markdown.js
    mock/          the shared in-memory database (db.js), audit helper, seed JSON in data/
  features/
    <name>/
      pages/       one page per route; only arranges components
      components/  the pieces of those pages
      hooks/       react-query hooks (useX) the components call
      api.js       the feature's backend calls (mock or real)
      mock.js      the feature's mock answers
      index.js     what the feature exposes: its page(s), and any piece another feature may use
```

Features: `auth` (login, profile, password), `dashboard`, `users` (list + detail), `ai-usage`, `aws-cost`, `revenue`, `plans` (plans + passes),
`reported-messages`, `settings`, `team`, `downloads`, `audit-log`.

Each folder has its own README: [features](src/features/FEATURES.md) (and one inside every feature), [app](src/app/APP.md), [config](src/config/CONFIG.md), [context](src/context/AUTH_CONTEXT.md), [routes](src/routes/ROUTES.md), [components](src/components/COMPONENTS.md) and [lib](src/lib/LIB.md).

Import with the `@/` alias (`@/features/users/hooks/useUsers`), never with long `../../` paths.

## Rules

1. **Pages only arrange components.** No fetching, no business logic in a page beyond local filter state and permission flags.
2. **API calls live in `features/<name>/api.js` only.** Components use hooks; hooks call `api.js`.
3. **Features never import each other's internals.** If two features need the same thing, it goes in `components/ui`, `lib` or `lib/mock`,
   or the feature that owns it exports it from its `index.js` (the Plans page shows the users feature's `BuyerPanel` this way).
4. **Every page shows loading, empty and error states.** Wrap the query in `QueryBoundary`.
5. **Shared mock data lives in `lib/mock/db.js`**, so a change on one screen shows up on the others (a refund changes Revenue and the passes list).
6. **Access is checked twice**: `RoleGuard` and the components hide what a person may not open or change; the admin API enforces the
   same rules on every call (`403 forbidden_role`). The UI check is only for a clean screen, never for security.
7. **No extra libraries or top-level folders** without agreeing on them first.

## Roles and permissions

Roles are `owner`, `admin`, `developer` and `viewer`. A role is only a starting point; each person has a level per screen (`none`, `view`, `change`)
set on the Team page, and the permission keys are the server's (`dashboard`, `users`, `ai_usage`, `revenue`, `plans`, `reports`, `settings`,
`downloads`, `audit`). Developers see only the reported-message tickets assigned to them; only owners and admins assign or reopen tickets.
The Team page and publishing new Terms are for owners only.

## Adding a feature

1. Create `src/features/<name>/` with `pages`, `components`, `hooks`, `api.js`, `mock.js`, `index.js`.
2. Export the page from the feature's `index.js`.
3. Add one entry to `src/config/navigation.js` (label, path, icon, page, and the `screen` permission it needs).

## Fonts

The UI uses a Helvetica Neue font stack with Helvetica/Arial fallbacks. To self-host Helvetica Neue, put licensed `.woff2` files in `public/fonts`
and enable the commented `@font-face` block in `src/index.css`.
