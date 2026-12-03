# audit-log

A read-only record of every sign-in, change and download. Nobody can edit or delete an entry.

- **Route:** `/audit-log`
- **Who can use it:** `view` on the `audit` screen
- **Permission screen:** `audit`

## What it shows

Newest first: when, who, action, target (a user links to the user's page, a ticket to the ticket), what changed (before → after), the reason and the IP.
Filters: who, action, from and to dates. **Load more** fetches the next page (cursor paging).

## Folder

| Path | What it is |
| --- | --- |
| `pages/AuditLogPage.jsx` | Filters, query, table |
| `components/` | `AuditFilters`, `AuditTable` |
| `hooks/useAuditLog.js` | `useAuditLog(filters)` (paged), `useAuditPeople()` |
| `api.js` / `mock.js` | `getAuditLog(filters)`, `getAuditPeople()` |

## Backend calls

`GET /audit?admin_id=&action=&from=&to=&cursor=`, `GET /audit/people`

## Where entries come from

The server writes an entry itself for each action. In the mock, other features call `addAudit(code, target, { changes, reason, who })` from `lib/mock/audit.js`.
The action codes are the server's (`user.suspend`, `plan.version`, ...), with labels in `config/audit.js`; when the server adds a code, add its label there
(an unknown code still shows, as the code itself).
Other features refresh this page's data by invalidating the `['audit-log']` query after they change something.
