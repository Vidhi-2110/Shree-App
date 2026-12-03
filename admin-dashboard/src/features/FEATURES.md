# features

One folder per module of the app. Each is self-contained: its pages, pieces, data calls and mock answers live together.

| Feature | Route | What it is | Permission screen |
| --- | --- | --- | --- |
| [auth](auth/AUTH.md) | `/login` | Sign-in, choosing your password, profile, password | none |
| [dashboard](dashboard/DASHBOARD.md) | `/` | Product health at a glance | `dashboard` |
| [users](users/USERS.md) | `/users`, `/users/:id` | Find users, see an account, act on it | `users` |
| [ai-usage](ai-usage/AI_USAGE.md) | `/ai-usage` | AI tokens, cost and quality | `ai_usage` |
| [aws-cost](aws-cost/AWS_COST.md) | `/aws-cost` | AWS cost against a budget | `revenue` |
| [revenue](revenue/REVENUE.md) | `/revenue` | Sales, costs and profit | `revenue` |
| [plans](plans/PLANS.md) | `/plans` | Plans and passes | `plans` |
| [reported-messages](reported-messages/REPORTED_MESSAGES.md) | `/reported-messages/:id?` | Reported messages as tickets | `reports` |
| [settings](settings/SETTINGS.md) | `/settings` | App-wide switches and texts | `settings` |
| [team](team/TEAM.md) | `/team` | People, roles, permissions (owners only) | owner |
| [downloads](downloads/DOWNLOADS.md) | `/downloads` | CSV reports | `downloads` |
| [audit-log](audit-log/AUDIT_LOG.md) | `/audit-log` | Read-only record of every action | `audit` |

## The shape of a feature

```
<feature>/
  pages/        one component per route; only arranges components
  components/   the pieces of those pages
  hooks/        react-query hooks the components call (useX)
  api.js        the only place that calls the backend (mock or real)
  mock.js       mock answers, used only when VITE_USE_MOCK is "true"
  index.js      what the feature exposes to the rest of the app (its pages, and any piece another feature may use)
```

## How data flows

`page` → `component` → `hook` (react-query) → `api.js` → `call(mockFn, realFn, adapt)` → `mock.js` **or** the admin API (whose answer `adapt` turns into the screen's shape).

## Rules

1. Pages only arrange components. 2. Backend calls only in `api.js`. 3. A feature never imports another feature's internals; shared things go in `components/ui`, `lib` or `lib/mock`, or in the owning feature's `index.js`.
4. Every page uses `QueryBoundary` for loading, empty and error states. 5. Import with `@/features/<name>/...`.

To add a feature see the root [README](../../README.md#adding-a-feature).
