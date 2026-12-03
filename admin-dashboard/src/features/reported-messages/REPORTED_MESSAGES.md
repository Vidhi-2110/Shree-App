# reported-messages

Messages users reported, handled as **tickets**. Who reported a message is never shown.

- **Route:** `/reported-messages`, and `/reported-messages/:id` to open a ticket beside the list (the link in the assignment email)
- **Who can use it:** `view` on the `reports` screen; `change` to work on a ticket
- **Permission screen:** `reports`

## Rules

- A **developer** sees only the tickets assigned to them. Owners and admins see all.
- Only **owners and admins** choose who a ticket is assigned to, and only they can **reopen** a closed one. A developer can change status and comment.
- Status flow: New → Assigned → In progress → Fixed or Won't fix. Closing needs a comment (it becomes the resolution). A closed ticket cannot be edited until reopened.
- A save sends only what changed (assignee, status, comment).
- **Opening a ticket is an audit entry** (it shows Shree's message and the user's note). That is why the ticket query never refetches in the background (`hooks/useTicket.js`); saving updates the cache instead.

## Folder

| Path | What it is |
| --- | --- |
| `pages/ReportedMessagesPage.jsx` | Filters, the list, and the ticket panel beside it (the ticket ID is in the address) |
| `components/` | `ReportsFilters`, `ReportsNotice`, `ReportsTable`, `TicketPanel`, `TicketFacts`, `Quote`, `WorkOnIt` (assign / status / comment), `ResolvedCard`, `ReopenDialog`, `TicketHistory` |
| `hooks/` | `useReports` (paged), `useTicket`, `useTicketMutations` (`useUpdateTicket`, `useReopenTicket`), `useAssignees` |
| `api.js` / `mock.js` | `getReportedMessages`, `getReportDetail`, `updateReport`, `reopenReport`, `getAssignees` |

## Backend calls

`GET /reports`, `GET /reports/:id` (writes the `report.open` audit entry), `PATCH /reports/:id`, `POST /reports/:id/reopen`, `GET /reports/assignees`

## Good to know

- Assignees are active team members who may change reported messages. The feature reads them through its own `getAssignees`, not from the team feature.
- Reasons and statuses are the server's codes, with labels in `config/constants.js`.
- The server enforces all the rules above; the screen only hides what you may not do.
