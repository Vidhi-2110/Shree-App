# lib/mock

Mock only. The real backend replaces everything in this folder.

- **`db.js`** — the in-memory database every feature's `mock.js` shares (users, reported messages, plans, team, settings, audit log, dollar rates, costs, AWS budgets). Because it is shared, a change in one place shows up everywhere, for example a refund on a user changes the Revenue page and the passes list. It also exports the signed-in person helpers (`me()`, `myRole()`, `ticketScope()`, `mayAssign()`) the mocks use to apply the same rules the backend must.
- **`audit.js`** — `addAudit(code, target, { changes, reason })` plus `diff` and `fresh` to build before → after lists.
- **`users.js`, `passes.js`, `revenue.js`, `userActions.js`** — calculations used by more than one feature (the users list and detail, passes built from users, the revenue maths, and the user/pass actions).
- **`data/*.json`** — the seed data. State is reset on a page reload.

Mock mode is the default. Set `VITE_USE_MOCK=false` to call the real backend instead; the shapes returned by `mock.js` files are the contract it should follow.
