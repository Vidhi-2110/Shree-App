# Shree Admin

The admin dashboard for the Shree AI companion app. React + Vite + Tailwind v4, with react-router, react-query, axios, recharts and lucide-react.
It runs on mock data by default, so you can use every screen without a backend.
To connect it to the real Shree admin API, follow **[BACKEND_INTEGRATION.md](BACKEND_INTEGRATION.md)**.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run build      # production build into dist/
```

Sign in with any team email from `src/lib/mock/data/team.json` (for example `admin@example.com`) and the password `ChangeMe-12345`.
A 6-digit code is "emailed"; on the mock server it is shown on screen.

### Mock data or the real backend

Set in `.env`:

| Variable | Meaning |
| --- | --- |
| `VITE_USE_MOCK=true` | (default) every call is answered from `src/lib/mock` after a short delay |
| `VITE_USE_MOCK=false` | every call goes to the real backend at `VITE_API_URL` (default `/api`) |

Each feature's `api.js` is the only place that talks to the backend. It wraps a function in `mock.js` with the real axios call:

```js
export const getTeam = () => call(() => mock.getTeam(), () => api.get('/team'))
```

## Folder map

```
src/
  app/             App, providers (query client, router, auth) and the route table
  config/          navigation.js (sidebar + routes), permissions.js, constants.js, audit.js
  context/         AuthContext: who is signed in, sign-in steps, idle timeout
  routes/          ProtectedRoute (signed in?) and RoleGuard (may this role open the page?)
  components/
    ui/            Card, Table, Modal, Button, Input, FilterBar, QueryBoundary, ErrorState, EmptyState, Loader ...
    charts/        small shared chart pieces
    layout/        DashboardLayout, Sidebar, Topbar
  lib/             api.js (axios + call()), permissions.js, format.js, file.js, markdown.js, useFilters.js
    mock/          the shared in-memory database (db.js), audit helper, seed JSON in data/
  features/
    <name>/
      pages/       one page per route; only arranges components
      components/  the pieces of those pages
      hooks/       react-query hooks (useX) the components call
      api.js       the feature's backend calls (mock or real)
      mock.js      the feature's mock answers
      index.js     what the feature exposes: its page(s)
```

Features: `auth` (login, profile, password), `dashboard`, `users` (list + detail), `ai-usage`, `aws-cost`, `revenue`, `plans` (plans + passes),
`reported-messages`, `settings`, `team`, `downloads`, `audit-log`.

Each folder has its own README: [features](src/features/FEATURES.md) (and one inside every feature), [app](src/app/APP.md), [config](src/config/CONFIG.md), [context](src/context/AUTH_CONTEXT.md), [routes](src/routes/ROUTES.md), [components](src/components/COMPONENTS.md) and [lib](src/lib/LIB.md).

Import with the `@/` alias (`@/features/users/hooks/useUsers`), never with long `../../` paths.

## Rules

1. **Pages only arrange components.** No fetching, no business logic in a page beyond local filter state and permission flags.
2. **API calls live in `features/<name>/api.js` only.** Components use hooks; hooks call `api.js`.
3. **Features never import each other's internals.** If two features need the same thing, it goes in `components/ui`, `lib` or `lib/mock`.
   (`config/navigation.js` and the layout may import a feature's `index.js`.)
4. **Every page shows loading, empty and error states.** Wrap the query in `QueryBoundary`.
5. **Shared mock data lives in `lib/mock/db.js`**, so a change on one screen shows up on the others (a refund changes Revenue and the passes list).
6. **Access is checked twice**: `RoleGuard` hides pages from roles without access, and the real backend must enforce the same rules.
7. **No extra libraries or top-level folders** without agreeing on them first.

## Roles and permissions

Roles are `owner`, `admin`, `developer` and `viewer`. A role is only a starting point; each person has a level per screen (`none`, `view`, `change`)
set on the Team page. Developers see only the reported-message tickets assigned to them; only owners and admins assign or reopen tickets.

## Adding a feature

1. Create `src/features/<name>/` with `pages`, `components`, `hooks`, `api.js`, `mock.js`, `index.js`.
2. Export the page from the feature's `index.js`.
3. Add one entry to `src/config/navigation.js` (label, path, icon, page, and the `screen` permission it needs).

## Fonts

The UI uses a Helvetica Neue font stack with Helvetica/Arial fallbacks. To self-host Helvetica Neue, put licensed `.woff2` files in `public/fonts`
and enable the commented `@font-face` block in `src/index.css`.
