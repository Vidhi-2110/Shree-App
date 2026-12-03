# Connecting the admin panel to the Shree backend (task guide)

This guide explains how the admin panel must talk to the Shree admin API: which call each screen makes, why,
and the rules the server enforces. It is written so you can connect the panel without reading the backend code.

## Your task

Right now every screen answers from sample data (`mock.js`). Your job is to connect each screen to the real admin
API, following this guide. Work through it in this order:

1. **The request layer** (section 3): the axios instance in `lib/api.js` with base `/admin/v1`, the session
   cookie, the `X-CSRF-Token` header, the `{ status, message, data }` envelope, errors, and the `call()` helper
   with an adapter per feature. The current code uses `/api`, a bearer token and `localStorage`: all three must go.
2. **Sign-in** (section 4): password, emailed code, CSRF token, the temporary-password screen, sign-out.
3. **Permissions** (section 5): the server's keys and role presets.
4. **Each screen** (section 6), one at a time. A good order: Dashboard, Users, Plans, Reported messages, Settings,
   Team, Downloads, Audit log, AI usage, AWS cost, Revenue.
5. **Security and deploying** (sections 8 and 10), including making `vite build` refuse mock mode.

Keep mock mode working as you go, so screens can still be built without a backend.

**About names in this guide:** the API facts (endpoints, fields, codes, rules, limits) are fixed by the server;
follow them exactly. Code names such as `lib/adapt.js`, `setCsrfToken`, `ChoosePasswordStep`, `AccessNotice`,
`BuyerPanel` or the `ACTIONS` table describe how a finished reference version did it. You may build it your own
way. When you're done, or stuck, compare with the reference on the `connect-backend` branch of this repo.

---

## 1. The big picture

```
Browser ──► https://admin.<domain>/            the panel (this app's built files, served by Caddy)
        └─► https://admin.<domain>/admin/v1/…  the admin API (Python, FastAPI)
```

- **One address for both.** Caddy (the web server on our machine) serves the panel's built files and sends every
  `/admin/v1/…` request to the admin API. The panel and the API share one address on purpose: sign-in uses a
  cookie limited to `/admin/v1`, and that only works when they share an address. No CORS is involved.
- **The admin API is separate from the app API** that the phone app uses. It has its own sign-in, its own
  database login (with no access to chat text or memory), and every change it makes goes into an audit log.
- **The server decides, the panel shows.** Every rule (who may do what, limits, checks) is enforced on the
  server. The panel hides buttons a person can't use so the screen stays clean, but that is never the security.

---

## 2. Running it

```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
```

| Variable | What it does |
| --- | --- |
| `VITE_USE_MOCK` | `false` (default): call the real admin API. `true`: answer from sample data in `src/lib/mock` (for building screens with no backend) |
| `VITE_API_URL` | Where the browser finds the API. Keep `/admin/v1` |
| `VITE_PROXY_TARGET` | Dev only: where `npm run dev` forwards `/admin/v1` (default `http://127.0.0.1:8001`, the admin API from the backend's `docker compose --profile app up`) |

- **Against the real API:** run the backend locally (or point `VITE_PROXY_TARGET` at a test server), then sign in
  with an admin account. The Vite dev server forwards `/admin/v1`, so the browser still sees one address.
- **Mock mode:** sign in with `admin@example.com` and the password `ChangeMe-12345`; the 6-digit code is shown on
  screen.
- **A build refuses mock mode** (`vite.config.js` stops with an error). Mock mode has no real sign-in, so it must
  never be deployed.
- Only `VITE_` values reach the browser. **Never put a secret in `.env`**: there is nothing secret the panel needs.

---

## 3. How a request travels (read this first)

```
page → component → hook (react-query) → features/<name>/api.js → call(mockFn, realFn, adapt) → admin API
```

### `src/lib/api.js`: the one axios instance
- `baseURL` is `/admin/v1`; `withCredentials: true`, so the browser sends the session cookie.
- **CSRF header:** every POST, PUT, PATCH and DELETE gets `X-CSRF-Token: <token>`. The token comes from sign-in
  (`POST /auth/verify-otp`) or `GET /account/profile`. It is kept **in memory only** (`setCsrfToken`), never in
  `localStorage`. If the server answers `csrf_invalid`, the interceptor fetches a fresh token from the profile and
  retries the change once.
- **Errors:** every failed call rejects with an `ApiError` holding:
  - `message`: the server's sentence, written to be shown to the user as it is;
  - `code`: a stable code to branch on (section 9);
  - `status`: the HTTP status;
  - `fields`: `[{ field, rule }]` for form errors.
- **Session events:** `session_expired` signs the person out; `password_change_required` sends them to "Choose
  your password". `AuthContext` listens through `onSessionEvent`.

### The envelope
Every answer from the admin API looks like this:

```json
{ "status": true,  "message": "Plans loaded.", "data": { … } }
{ "status": false, "code": "validation_failed", "message": "Some fields are missing or invalid.",
  "data": { "fields": [ { "field": "version.price_minor", "rule": "greater_than_equal" } ] } }
```

### `call(mockFn, realFn, adapt)`
Every function in a feature's `api.js` goes through it:
- **Real mode:** runs `realFn` (the axios call), takes `data` out of the envelope, and returns
  `adapt(data, message)`.
- **Mock mode:** returns `mockFn()`, already in the screen's shape.

```js
export const getTeam = () => call(() => mock.getTeam(), () => api.get('/team'), (d) => d.items.map(toMember))
```

### Adapters: the server's shape → the screen's shape
The server sends raw values. Each `api.js` converts them so components never see server field names:

| The server sends | The screen shows | Helper (`src/lib/adapt.js`) |
| --- | --- | --- |
| Money in **minor units** (`price_minor: 8000` = ₹80; cents for overseas) | `₹80` / `$4.99` | `money(minor, currency)` |
| US dollars as decimal strings (`"0.00320000"`) | `$0.00` | `usd(value)` |
| Shares 0–1 (`0.412`) | `41.2` (%) | `percent(share)` |
| Codes (`never_started`, `wont_fix`) | "Never started", "Wont fix" | `words(code)`, or a label table |
| Days as India dates `YYYY-MM-DD` | dates in Indian format | `rangeParams()`, `istMonth()`, `lib/format.js` |
| `market`: `all` / `india` / `overseas` | the market switch | `marketParam()` |

**Rule:** convert in `api.js` only. A component never multiplies by 100 or reads `snake_case` fields.

### Paging
Long lists come 50 at a time (passes: 100). The answer has `items` and `next_cursor` (`null` on the last page).
Hooks use react-query's `useInfiniteQuery`; tables show **Load more** while `hasNextPage`. Send the cursor back
exactly as you got it.

### Reasons
Almost every change takes a `reason` (5–500 characters) that the server writes to the audit log with a
before → after record. The shared `components/ui/ReasonDialog.jsx` asks for it.

---

## 4. Signing in and the session

| Step | Call | Notes |
| --- | --- | --- |
| 1. Email + password | `POST /auth/login` `{ email, password }` | → `{ login_token, sent_to, dev_code }`. A 6-digit code is emailed; it lasts 5 minutes and works once. `login_token` lasts 10 minutes. `dev_code` is filled only on a test server without email; production never sends it |
| 2. New code | `POST /auth/resend-otp` `{ login_token }` | At most 3 codes a minute, 30 seconds apart |
| 3. Code | `POST /auth/verify-otp` `{ login_token, code }` | Sets the HttpOnly cookie → `{ admin, csrf_token }`. Store the token with `setCsrfToken` |
| Who am I | `GET /account/profile` | Called when the app opens. `401` = not signed in. → `{ admin, csrf_token }` |
| My name | `PATCH /account/profile` `{ name }` | 1–60 characters |
| My password | `POST /account/change-password` `{ current_password, new_password }` | 12+ characters, not a common one. Signs out the person's other sessions |
| Sign out | `POST /auth/logout` | |

- **Temporary password:** an invite or a reset emails one, valid 48 hours. After signing in with it,
  `admin.must_change_password` is `true`, and every call except profile, change-password and logout answers
  `403 password_change_required`. `ChoosePasswordStep` handles this; `ProtectedRoute` keeps the person on
  `/login` until it's done.
- **Lockout:** 5 wrong passwords lock the account for 15 minutes (`account_locked`).
- **Session end:** after 30 idle minutes or 12 hours in all, the server answers `session_expired`. The panel also
  signs out after 30 idle minutes and clears every cached query, so nothing stays on screen for the next person.
- **Nothing about the session lives in the browser** besides the HttpOnly cookie. Don't add tokens to
  `localStorage` or `sessionStorage`.

Files: `features/auth/*`, `context/AuthContext.jsx`, `routes/ProtectedRoute.jsx`.

---

## 5. Roles and permissions

- **Roles** (`config/permissions.js`): `owner`, `admin`, `developer`, `viewer`. A role is only a starting
  preset; what counts is each person's **level per screen**: `none`, `view` or `change`.
- **Permission keys** (the server's, used everywhere): `dashboard`, `ai_usage`, `revenue`, `users`, `reports`,
  `plans`, `settings`, `downloads`, `audit`. `admin.permissions` lists only the screens a person may open.
- **Presets** (identical to the server's):

| Role | Gets |
| --- | --- |
| owner | everything, plus the Team page and publishing Terms |
| admin | change on revenue, users, reports and plans; view on dashboard, ai_usage, settings, downloads and audit |
| developer | change on reports; view on dashboard and ai_usage. Sees **only the tickets assigned to them** |
| viewer | view on dashboard, ai_usage, users and downloads |

- **Owner-only:** the Team page and `POST /legal` (publishing new Terms).
- **Owners and admins only:** assigning, reassigning and reopening tickets.
- **In the panel:**
  - `lib/permissions.js` gives `levelOf(user, screen)`, `canChange`, `canAccess`, `isOwner` and `canAssign`;
  - `RoleGuard` hides pages;
  - components hide buttons.
- **On the server:** every call checks again and answers `403 forbidden_role` when not allowed.
- **When the backend adds a screen,** update `SCREENS` and the presets in `config/permissions.js`.
  `GET /team/screens` returns the server's list if you ever want to read it from there.

---

## 6. Screen by screen

Each feature folder has `api.js` (calls and adapters), `mock.js`, `hooks/`, `components/` and `pages/`. The
**Needs** line is the permission the server checks.

### Dashboard: `/` · Needs: Dashboard view
| Call | Why |
| --- | --- |
| `GET /dashboard?market=&from=&to=` | Users, messages, sign-ups, gender, activity groups, daily charts, splits, retention |
| `GET /revenue?market=&month=` | Only for people with Revenue view, to fill the "Profit this month" card |

`activity_groups` keys are `active`, `cooling`, `inactive`, `dormant` and `never_started`. Clicking one opens
Users filtered with `?group=`.

### Users: `/users`, `/users/:id` · Needs: Users view (changes: Users change)
| Call | Why |
| --- | --- |
| `GET /users?q=&group=&status=&plan=&gender=&market=&signed_up_from=&signed_up_to=&sort=&order=&cursor=` | The list. Emails come **masked**; `q` matches an exact ID or email |
| `GET /users/{id}` | The account page (404 = not found or deleted) |
| `GET /users/{id}/usage?period=today\|7d\|30d\|all` | The AI use card, fetched per period |
| `GET /users/{id}/orders` | Payments card (Revenue view). `can_refund` says whether Refund is offered |
| `POST /users/{id}/suspend` · `/unsuspend` · `/logout-all` | Account actions, each `{ reason }` |
| `POST /users/{id}/market` `{ market, reason }` | Correct the user's market |
| `POST /users/{id}/delete` `{ confirm: "DELETE", reason }` | Deletes everything; the page returns to the list |
| `POST /users/{id}/passes/extend` `{ hours, reason }` | Plans change |
| `POST /users/{id}/passes/give` `{ plan_code, reason }` | A complimentary pass. Lasts the plan's length; starts now, or when the live pass ends. Offer only plans on sale in the user's market |
| `POST /users/{id}/passes/end` `{ reason }` | End the live pass (Plans change) |
| `POST /orders/{id}/refund` `{ reason }` | Revenue change; only when `can_refund` (our own checkout; store purchases are refunded by the store) |
| `GET /plans` | Plan names for the filter and the complimentary-pass choice |

All actions live in the `ACTIONS` table in `users/api.js`; `userAction(id, action, payload)` sends them. The
users feature also exports `BuyerPanel` (from `features/users/index.js`), which the Plans page shows beside the
passes list.

### AI usage: `/ai-usage` · Needs: AI usage view
| Call | Why |
| --- | --- |
| `GET /ai-usage?market=&from=&to=` | Tiles, totals, tokens per day, speed, quality signals, cost by purpose |
| `GET /ai-usage/heaviest?market=&limit=20` | Heaviest users (masked emails, plan, 30-day tokens and cost) |

Costs are in US dollars. Rupees appear on Revenue, using the month's exchange rate.

### AWS cost: `/aws-cost` · Needs: Revenue view
| Call | Why |
| --- | --- |
| `GET /aws-cost?environment=production\|staging&month=YYYY-MM` | Per day and per service, budget, forecast, `months` for the picker. `sample: true` until AWS is connected |
| `GET /settings`, then `PATCH /settings/aws_budget` `{ value, reason }` | Changing the budget needs **Settings change**: the budget *is* the `aws_budget` setting. Send the whole value with only your environment's number changed |

### Revenue: `/revenue` · Needs: Revenue view (changes: Revenue change)
| Call | Why |
| --- | --- |
| `GET /revenue?market=&month=` | Sales to profit, monthly trend, by store, by plan, alerts. Amounts are in the answer's `currency` (rupees for India and for all markets; dollars for overseas alone) |
| `GET /other-costs?month=` · `POST /other-costs` `{ month, name, category, amount_paise }` · `DELETE /other-costs/{id}` | Costs that aren't AI or AWS |
| `GET /fx-rates` · `PUT /fx-rates/{YYYY-MM}` `{ usd_inr, source }` | One dollar-to-rupee rate a month. Without one, dollar-based rupee figures are blank and an alert says so |

### Plans and passes: `/plans` · Needs: Plans view (changes: Plans change)
| Call | Why |
| --- | --- |
| `GET /plans?market=` | Plans with their current version. The free plan has no market (shown as both) |
| `GET /models` | The reply models an admin may choose: only the ones engineers marked in the server's `models.yaml` (today Gemini 3.5 Flash Lite and Claude Haiku 5.5). Anyone with Plans view can read it |
| `POST /plans` `{ code, market, visible_in_app, version, reason }` | A new plan, created as a draft |
| `POST /plans/{id}/versions` `{ version, reason }` | A change of price or limits makes a **new version**; buyers keep what they bought. The answer's `message` says when the App Store or Google Play price must be changed too: show it |
| `PATCH /plans/{id}` `{ status: "active" }` or `{ visible_in_app }` + `reason` | Publish; show or hide in the app |
| `POST /plans/{id}/retire` `{ reason }` | Retire (plans are never deleted) |
| `PUT /plans/{id}/store-products` `{ app_store_product_id, google_play_product_id, reason }` | Send both every time; `null` = not sold in that store |
| `GET /passes?plan=&state=&source=&market=&cursor=` | Every pass, masked buyer, 100 at a time |

`version` = `{ name, price_minor, duration_hours, message_limit, daily_limit, reply_model_ref, benefits }`.
`message_limit`/`daily_limit` `null` = no cap. The free plan has no duration, is never in a store, and can't be
published or retired. Any other model is refused (`unknown_model`).

### Reported messages: `/reported-messages`, `/reported-messages/:id` · Needs: Reports view (changes: Reports change)
| Call | Why |
| --- | --- |
| `GET /reports?market=&status=&reason=&cursor=` | The tickets. `status` is one status, or `open` / `resolved`. The reported text is **not** in the list |
| `GET /reports/{id}` | Opens a ticket with Shree's message and the user's note. **Opening is an audit entry**, so the hook never refetches it in the background |
| `PATCH /reports/{id}` `{ assigned_to?, status?, comment? }` | Send only what changed. Closing (`fixed` / `wont_fix`) needs a comment. A closed ticket can't change until reopened |
| `POST /reports/{id}/reopen` `{ reason, assigned_to }` | Owners and admins |
| `GET /reports/assignees` | Who a ticket can go to |

- **Statuses:** `new` → `assigned` → `in_progress` → `fixed` or `wont_fix`.
- **Reasons:** `inappropriate_sexual`, `harmful_unsafe`, `hateful`, `wrong_information`, `other`. Both lists,
  with their labels, are in `config/constants.js`.
- **Roles:** a developer sees and moves only their own tickets; only owners and admins assign.
- **Email link:** the assignment email links to `/reported-messages/<id>`, which opens that ticket beside the list.

### Settings: `/settings` · Needs: Settings view (changes: Settings change)
| Call | Why |
| --- | --- |
| `GET /settings` | Every card: `key`, `title`, `about`, `value`, who changed it and when. Show the server's title and about |
| `PATCH /settings/{key}` `{ value, reason }` | Save one card. Send the card's **whole** value. The app sees it at once; turning maintenance on closes every open chat |
| `POST /settings/pictures` `{ use: "avatar"\|"photo", image_base64 }` | Upload Shree's picture → `path`, which you then save in the `companion` card. Square, at least 192 px (avatar) or 720 px (photo), up to 2 MB |
| `GET /settings/pictures/{name}` | Shows an uploaded picture (`pictureSrc()` builds the address) |
| `GET /legal` | Terms and Privacy: the version in force, history, email progress |
| `POST /legal` `{ terms, privacy, reason, email_users, summary }` | **Owners only.** Publishes a new version (published ones never change). With `email_users`, users get "what's changed", 1,500 a day |

Setting keys: `app_version`, `features`, `maintenance`, `share`, `support_email`, `companion`,
`messages_per_minute`, `reply_wait_ms`, `reply_wait_cap_ms`, `aws_budget`, `payments`. Invalid values come back as
`validation_failed` with `fields`, and the server's sentence is shown on the card.

### Team: `/team` · Needs: Owner
| Call | Why |
| --- | --- |
| `GET /team` | Everyone, with role, permissions, status (`active` / `disabled`) and last sign-in |
| `POST /team/invite` `{ email, name, role, permissions? }` | Emails a temporary password (48 hours). → `{ member, emailed, temporary_password }`. If `emailed` is false, show `temporary_password` **once** (`AccessNotice`), never store it |
| `PATCH /team/{id}` | **One change per call**: `{ role }`, or `{ permissions }`, or `{ status: "active"\|"disabled" }`. A new role starts from its preset, so save the role first, then permissions if they differ |
| `POST /team/{id}/reset` | Ends their sessions and emails a new temporary password (same answer as invite) |

Send `permissions` as `{ key: "view"\|"change" }`: leave screens with no access out, and send nothing for an
owner. You can't act on yourself, and the last active owner can't be turned off or changed (`last_owner`).

### Downloads: `/downloads` · Needs: Downloads view (each report has its own rule)
| Call | Why |
| --- | --- |
| `GET /exports` | The reports this person may download, `per_hour` (20), `used_this_hour`, `data_through` |
| `GET /exports/{report_type}?market=&from=&to=` | The CSV itself (`responseType: 'blob'`). Use the file name from `Content-Disposition`. Errors still come as the JSON envelope inside the blob (`lib/api.js` reads it) |

No file contains chat text or full emails. Every download is in the audit log. Tables elsewhere have **no**
"Export CSV" button on purpose: files only come from here, where the server limits and records them.

### Audit log: `/audit-log` · Needs: Audit view
| Call | Why |
| --- | --- |
| `GET /audit?admin_id=&action=&from=&to=&cursor=` | Newest first, 50 at a time. `action` is one code (`plan.version`) or a group (`plan`) |
| `GET /audit/people` | Everyone ever on the team, for the "Who" filter |

Entries carry `before` and `after`; `audit-log/api.js` turns them into "field: before → after" rows. The
action codes and labels are in `config/audit.js`. An unknown code still shows, as the code itself.

---

## 7. Error codes to handle

| Code | HTTP | What the panel does |
| --- | --- | --- |
| `validation_failed` | 422 | Show `message`, and mark `fields` on the form |
| `forbidden_role` | 403 | Show `message`; the person lacks the permission |
| `not_found` | 404 | Show "not found" (a user or ticket page) |
| `session_expired` | 401 | Sign out (handled globally) |
| `password_change_required` | 403 | Go to "Choose your password" (handled globally) |
| `csrf_invalid` | 403 | Refresh the token and retry once (handled globally) |
| `invalid_credentials` · `account_locked` · `code_invalid` · `login_token_expired` · `temporary_password_expired` | 401/403/423 | Sign-in screens show `message` |
| `rate_limited` | 429 | Show `message` (too many codes or downloads) |
| `last_owner` | 409 | Team: keep at least one owner |
| `email_unavailable` | 503 | Email couldn't be sent; try again |
| anything else | 5xx | Show `message`; the error state offers "Try again" |

Always show the server's `message`: it is written for the user and contains no technical details.

---

## 8. Security rules for the panel

1. **No tokens in storage.** The session is the HttpOnly cookie; the CSRF token lives in memory.
2. **Never trust the panel for access:** hide what a person can't use, but the server is the check.
3. **No chat text, full emails or card details** appear anywhere in the panel; the API doesn't send them.
4. **Temporary passwords** are shown once and never stored, logged or kept after the notice closes.
5. **Content-Security-Policy:** on the server, Caddy only allows scripts, styles, images and connections from
   our own address. So:
   - no inline `<script>`;
   - no CDN scripts, fonts or images from other sites;
   - no `eval`;
   - pictures from `data:`/`blob:` are fine.

   If you add a library, check it doesn't load anything from outside.
6. **Mock mode never ships** (the build refuses it).
7. **No secrets in `.env`**; everything `VITE_` is public.

---

## 9. Adding or changing something

**A new call on an existing screen:**
1. Find the endpoint in the backend's `docs/api/admin-api.md` (or Swagger at `https://<staging admin domain>/docs`).
2. Add a function to the feature's `api.js` with `call(mockFn, realFn, adapt)`, and convert the answer there.
3. Add the matching mock in `mock.js` (same shape as `adapt` returns) so mock mode keeps working.
4. Add a react-query hook in `hooks/`. For a change, invalidate the queries it affects, and `['audit-log']`.
5. Use the hook in a component; check the permission with `lib/permissions.js`.

**A new screen:** create `features/<name>/` (`pages`, `components`, `hooks`, `api.js`, `mock.js`, `index.js`),
then add one entry to `config/navigation.js` (label, path, icon, page, and the `screen` permission).

**If the backend changes a field or adds one:** change only the adapter in that feature's `api.js`; components
keep their shape.

**Before a pull request:** `npm run lint` (0 warnings) and `npm run build`.

---

## 10. Deploying

1. `npm ci && npm run build` (with `VITE_USE_MOCK` unset or `false`).
2. Copy the contents of `dist/` to `~/Shree/deploy/admin-panel/` on the server. Caddy serves the new files at
   once, with no restart.
3. On the server, `ADMIN_PANEL_ORIGIN=https://admin.<domain>` (the links in emails use it).

---

## 11. Where to find more

| What | Where |
| --- | --- |
| Every endpoint, field and error in full | Backend repo: `docs/api/admin-api.md` and `docs/api/admin-openapi.json` |
| Try the API in the browser | Swagger at `https://<staging admin domain>/docs` (test servers only) |
| Each screen's files | `src/features/<name>/<NAME>.md` |
| Shared pieces | `src/components/COMPONENTS.md`, `src/lib/LIB.md`, `src/config/CONFIG.md` |
| Questions about a rule or a missing field | Ask the founder; the backend changes go through the backend repo |
