# reported-messages

Messages users reported, handled as **tickets**. Who reported a message is never shown.

- **Route:** `/reported-messages`
- **Who can use it:** `view` on the `reports` screen; `change` to work on a ticket
- **Permission screen:** `reports`

## Rules

- A **developer** sees only the tickets assigned to them. Owners and admins see all.
- Only **owners and admins** choose who a ticket is assigned to, and only they can **reopen** a closed one. A developer can change status and comment.
- Status flow: New → Assigned → In progress → Fixed or Won't fix. Closing needs a comment (it becomes the resolution). A closed ticket cannot be edited until reopened.
- **Opening a ticket is an audit entry** (it shows Shree's message and the user's note). That is why the ticket query never refetches in the background (`hooks/useTicket.js`); saving updates the cache instead.

## Folder

| Path | What it is |
| --- | --- |
| `pages/ReportedMessagesPage.jsx` | Market and status filters, the list, and the ticket panel beside it |
| `components/` | `ReportsFilters`, `ReportsNotice`, `ReportsTable`, `TicketPanel`, `TicketFacts`, `Quote`, `WorkOnIt` (assign / status / comment), `ResolvedCard`, `ReopenDialog`, `TicketHistory` |
| `hooks/` | `useReports`, `useTicket`, `useTicketMutations`, `useAssignees` |
| `api.js` / `mock.js` | `getReportedMessages`, `getReportDetail`, `updateReport`, `reopenReport`, `getAssignees` |

## Backend calls

`GET /reported-messages`, `GET /reported-messages/:id` (must write the audit entry), `PATCH /reported-messages/:id`, `POST /reported-messages/:id/reopen`, `GET /reported-messages/assignees`

## Good to know

- Assignees are active team members who may change reported messages. The feature reads them through its own `getAssignees`, not from the team feature.
- Constants (reasons, statuses, open/closed) are in `config/constants.js`.
- The backend must enforce all the rules above, not only the screen.
