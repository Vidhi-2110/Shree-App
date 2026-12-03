# users

Find a user, see their account, and act on it (suspend, refund, extend a pass, and so on).

- **Routes:** `/users` (list) and `/users/:id` (detail)
- **Who can use it:** `view` on the `users` screen; `change` is needed for the actions
- **Permission screen:** `users`

## List page

Filters (market, exact ID or email search, activity group, status, gender, plan, sign-up dates, sort), a table with **masked** emails, and CSV export. The Dashboard's "Users by last message" opens this page with `?group=` already set.
The URL query is the single source of the filters (`hooks/useUserFilters.js`), so the page can be linked and the back button works.

## Detail page

Header, facts, account cards, payments, passes (give / extend / end / refund), phones, AI use, and actions (suspend, reactivate, log out everywhere, change market, delete). Every action opens a dialog that asks for a **reason**; the reason goes to the audit log.

## Folder

| Path | What it is |
| --- | --- |
| `pages/` | `UsersPage`, `UserDetailPage` |
| `components/` | `UserFilters`, `UsersTable`, `UserHeader`, `Facts`, `AccountCards`, `PaymentsCard`, `PassActionsCard`, `PhonesCard`, `AiUseCard`, `UserActions`, `UserActionDialog` |
| `hooks/` | `useUsers`, `useUser`, `useUserAction`, `useUserFilters`, `useAssignablePlans` |
| `api.js` / `mock.js` | `getUsers`, `getUser`, `userAction`, `getAssignablePlans` |
| `index.js` | Exposes `UsersPage` and `UserDetailPage` |

## Backend calls

`GET /users`, `GET /users/:id`, `POST /users/:id/actions` (`{ action, ...payload }`), `GET /plans` (for the complimentary-pass choices)

## Good to know

- Action rules (what each action does and which audit code it writes) live in `lib/mock/userActions.js`, shared with the Plans page, which can act on a pass's buyer.
- Full emails are never shown. Deleting an account needs the word DELETE typed.
- The dialog itself is the shared `components/ui/ReasonDialog.jsx`.
