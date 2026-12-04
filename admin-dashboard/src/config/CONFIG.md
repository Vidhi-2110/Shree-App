# config

Plain data that the app is configured from. No components and no API calls.

| File | What it holds |
| --- | --- |
| `navigation.js` | The single source of truth for the sidebar, the routes and the breadcrumb. One entry per module: label, path, icon, page, and the `screen` permission (or `owner: true`) it needs. An entry may have a `detail` page (for example `/users/:id`), or a `param` that is an optional part of the same page's address (`/reported-messages/:id?`: the ticket link in the emails opens that ticket beside the list) |
| `permissions.js` | `SCREENS` (each of the server's permission keys and whether it can be `change`d), `TEAM_ROLES`, and `presetFor(role)`, the starting permissions of each role (the same presets as the server) |
| `constants.js` | The reported-message reasons and statuses as the server's codes with their labels (`REPORT_REASONS`, `REPORT_STATUSES`, `REPORT_CLOSED`, `reportReason`, `reportStatus`) |
| `filters.js` | `MARKETS` (All, India, Overseas) and `RANGES` (Today, 7 days, 30 days, This month): the market switch and quick date ranges on every screen |
| `audit.js` | Every audit-log action code the server writes (`user.suspend`, `pass.give`, ...) with its label (`auditLabel(code)`), and the groups for the filter |

Roles are `owner`, `admin`, `developer` and `viewer`. A role is only a starting point; each person's per-screen level (`none`, `view`, `change`) is what counts.
