# team

Who is on the team, their role and what each person may use. Owners only.

- **Route:** `/team`
- **Who can use it:** owners (`owner: true` in `config/navigation.js`)
- **Permission screen:** none

## What you can do

- **Invite someone:** email, name, role and permissions. They get a one-time link (48 hours) to choose a password; every sign-in then needs an emailed code.
- **Permissions…:** change a role and the level per screen (none / view / change). A role is only a starting point (`presetFor(role)` in `config/permissions.js`); the permissions are what count. Owners always may use everything.
- **Turn off / Turn on:** a turned-off person is signed out and cannot sign in.
- **Reset:** the password stops working and a new one-time link is emailed.
- You cannot act on your own row.

## Folder

| Path | What it is |
| --- | --- |
| `pages/TeamPage.jsx` | List, "show turned-off people", dialogs |
| `components/` | `TeamTable`, `MemberDialog` (invite / edit), `PermissionGrid`, `TeamActionDialog` (confirm off / on / reset), `InviteLinkNotice`, `mayUse.js` |
| `hooks/` | `useTeam`, `useTeamMutations` (`useSaveMember`, `useMemberAction`) |
| `api.js` / `mock.js` | `getTeam`, `inviteMember`, `updateMember`, `setMemberOn`, `resetMember` |

## Backend calls

`GET /team`, `POST /team/invite`, `PATCH /team/:id`, `POST /team/:id/{on|off}`, `POST /team/:id/reset`

## Good to know

- On a test server without email, the response includes `testToken` and the page shows the link (`InviteLinkNotice`). A real backend must not return it.
- The mock never sends passwords or tokens to the screen (`teamView` in `mock.js`).
- Every change is in the audit log, and changing the team refreshes the "who can I assign a ticket to" list.
