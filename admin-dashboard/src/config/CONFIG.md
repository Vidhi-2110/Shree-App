# config

Plain data that the app is configured from. No components and no API calls.

| File | What it holds |
| --- | --- |
| `navigation.js` | The single source of truth for the sidebar, the routes and the breadcrumb. One entry per module: label, path, icon, page, and the `screen` permission (or `owner: true`) it needs. An entry may have a `detail` page (for example `/users/:id`) |
| `permissions.js` | `SCREENS` (each permission key and whether it can be `change`d), `TEAM_ROLES`, and `presetFor(role)`, the starting permissions of each role |
| `constants.js` | Shared option lists: user statuses, plan names, reply models, report reasons/statuses (open vs closed), and the downloadable reports with their access rules |
| `audit.js` | Every audit-log action code with its label (`auditLabel(code)`) |

Roles are `owner`, `admin`, `developer` and `viewer`. A role is only a starting point; each person's per-screen level (`none`, `view`, `change`) is what counts.
