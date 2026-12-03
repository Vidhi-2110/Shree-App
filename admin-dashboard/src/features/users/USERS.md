# users

Find a user, see their account, and act on it (suspend, refund, give or extend a pass, and so on).

- **Routes:** `/users` (list) and `/users/:id` (detail)
- **Who can use it:** `view` on the `users` screen; `change` for the account actions. Pass actions need Plans: change, and payments need Revenue: view (refunds Revenue: change)
- **Permission screen:** `users`

## List page

Filters (market, exact ID or email search, activity group, status, gender, plan, sign-up dates, sort and order), a table with **masked** emails,
and **Load more** (the server sends 50 at a time with a cursor). The Dashboard's "Users by last message" opens this page with `?group=` already set.
The URL query is the single source of the filters (`hooks/useUserFilters.js`), so the page can be linked and the back button works.

## Detail page

Header, facts, account cards, AI use (today / 7 / 30 days / all, fetched per period), payments with Refund, pass actions
(extend, give a complimentary pass, end the live pass), phones, and account actions (suspend, unsuspend, log out everywhere,
change market, delete). Every action opens a dialog that asks for a **reason** (5+ characters); the server writes it to the audit log.
A complimentary pass is one of the plans on sale in the user's market: it lasts the plan's length and starts now, or when the live pass ends.

## Folder

| Path | What it is |
| --- | --- |
| `pages/` | `UsersPage`, `UserDetailPage` |
| `components/` | `UserFilters`, `UsersTable`, `UserHeader`, `Facts`, `AccountCards`, `PaymentsCard`, `PassActionsCard`, `PhonesCard`, `AiUseCard`, `UserActions`, `UserActionDialog`, `BuyerPanel` (the account beside the Plans page's passes list) |
| `hooks/` | `useUsers` (paged), `useUser`, `useUserUsage`, `useUserPayments`, `useUserAction`, `useUserFilters`, `usePlanChoices` |
| `api.js` / `mock.js` | `getUsers`, `getUser`, `getUserUsage`, `getUserPayments`, `userAction`, `getPlanChoices` |
| `index.js` | Exposes `UsersPage`, `UserDetailPage` and `BuyerPanel` |

## Backend calls

`GET /users`, `GET /users/:id`, `GET /users/:id/usage?period=`, `GET /users/:id/orders`,
`POST /users/:id/{suspend|unsuspend|logout-all|market|delete}`, `POST /users/:id/passes/{give|extend|end}`, `POST /orders/:id/refund`,
`GET /plans` (for the complimentary-pass choices). `userAction` maps each action to its endpoint (`ACTIONS` in `api.js`).

## Good to know

- Full emails are never shown. Deleting an account needs the word DELETE typed, and then the page goes back to the list.
- Only payments made through our own checkout can be refunded here (the server says which); store purchases are refunded by the store.
- The dialog itself is the shared `components/ui/ReasonDialog.jsx`. The mock's action rules are in `lib/mock/userActions.js`.
