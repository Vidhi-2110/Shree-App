# team

Who is on the team, their role and what each person may use. Owners only.

- **Route:** `/team`
- **Who can use it:** owners (`owner: true` in `config/navigation.js`)
- **Permission screen:** none

## What you can do

- **Invite someone:** email, name, role and permissions. The server emails a **temporary password** (48 hours). If the email could not be
  sent, the password is shown to you once instead (`AccessNotice`) to give them privately. They sign in with it, then choose their own
  password; every sign-in needs an emailed code.
- **Permissions…:** change a role and the level per screen (none / view / change). A role is only a starting point (`presetFor(role)` in
  `config/permissions.js`, the same presets as the server); the permissions are what count. Owners always may use everything: for the owner role the grid is greyed out
  and also lists Team (view + change), which only owners have and nobody can be given.
  The server takes one change at a time, so a new role is saved first and then the permissions.
- **Turn off / Turn on:** a turned-off person is signed out and cannot sign in.
- **Reset:** their password stops working, they are signed out, and a new temporary password is emailed (or shown to you once, as above).
- You cannot act on your own row, and the last active owner cannot be turned off or made something else.
- **Protected owners** (🔒 next to the role; the owner made with the server command) have no actions menu: nobody can remove,
  turn off, demote or reset them here, not even another owner. Only `python -m shree.admin.owner` on the server can
  (`protect`, `unprotect`, `restore`); the server answers `409 protected_owner` otherwise (backend ADR-0055).

## Folder

| Path | What it is |
| --- | --- |
| `pages/TeamPage.jsx` | List, "show turned-off people", dialogs |
| `components/` | `TeamTable` (with when an unused invite runs out), `MemberDialog` (invite / edit), `PermissionGrid`, `TeamActionDialog` (confirm off / on / reset), `AccessNotice` (the temporary password, once), `ScreenChip` (`ScreenChip`, `RoleChip` and `Chip`: a screen or role as a soft pill in its colour, `screenColor` and `roleColor` in `config/permissions.js`) |
| `hooks/` | `useTeam`, `useTeamMutations` (`useSaveMember`, `useMemberAction`) |
| `api.js` / `mock.js` | `getTeam`, `inviteMember`, `updateMember`, `setMemberOn`, `resetMember` |

## Backend calls

`GET /team`, `POST /team/invite`, `PATCH /team/:id` (`role`, `permissions` or `status`), `POST /team/:id/reset`

## Good to know

- The temporary password is only in the answer to the invite or reset and is never stored by the panel; closing the notice forgets it.
- The mock never sends stored passwords to the screen (`teamView` in `mock.js`).
- Every change is in the audit log, and changing the team refreshes the "who can I assign a ticket to" list.
