# audit-log

A read-only record of every sign-in, change and download. Nobody can edit or delete an entry.

- **Route:** `/audit-log`
- **Who can use it:** `view` on the `audit` screen
- **Permission screen:** `audit`

## What it shows

Newest first: when, who, action, target (a user target links to the user's page), what changed (before → after), the reason and the IP.
Filters: who, action, from and to dates.

## Folder

| Path | What it is |
| --- | --- |
| `pages/AuditLogPage.jsx` | Filters, query, table |
| `components/` | `AuditFilters`, `AuditTable` |
| `hooks/useAuditLog.js` | `useAuditLog(filters)`, `useAuditPeople()` |
| `api.js` / `mock.js` | `getAuditLog(filters)`, `getAuditPeople()` |

## Backend calls

`GET /audit-log?who=&action=&from=&to=`, `GET /audit-log/people`

## Where entries come from

The real backend writes an entry itself for each action. In the mock, other features call `addAudit(code, target, { changes, reason })` from `lib/mock/audit.js`.
The action codes and their labels are in `config/audit.js`; add a code there when you add something that must be audited.
Other features refresh this page's data by invalidating the `['audit-log']` query after they change something.
