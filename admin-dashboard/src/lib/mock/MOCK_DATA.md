# lib/mock

Mock only (`VITE_USE_MOCK=true`, never in a build). The admin API replaces everything in this folder.

- **`db.js`** — the in-memory database every feature's `mock.js` shares (users, reported messages, plans, team, settings, audit log, dollar rates, costs, AWS budgets). Because it is shared, a change in one place shows up everywhere, for example a refund on a user changes the Revenue page and the passes list. It also exports the signed-in person helpers (`me()`, `myId()`, `myRole()`, `ticketScope()`, `mayAssign()`) the mocks use to apply the same rules as the server.
- **`audit.js`** — `addAudit(code, target, { changes, reason, who })` (codes are the server's, such as `user.suspend`) plus `diff` and `fresh` to build before → after lists.
- **`users.js`, `passes.js`, `revenue.js`, `userActions.js`** — calculations used by more than one feature (the users list and detail, passes built from users, the revenue maths, and the user/pass actions).
- **`data/*.json`** — the seed data. State is reset on a page reload.

A `mock.js` returns what the screens use (the shape the feature's adapter makes from the server's answer), and mirrors the server's rules: reasons of 5+ characters, who may assign, owner-only actions, keeping an owner. The contract is the admin API's (`docs/api/admin-api.md` in the backend repo), not these files.
