# Admin API — Shree V1

Status: **v1.22** · Last updated: 2026-12-03 · **Built:** B1 sign-in with an emailed code and invites
(resets by an owner, ADR-0041; password change, ADR-0043; emailed codes and permissions per screen,
ADR-0044; an emailed temporary password instead of a setup link, ADR-0051; reported messages as tickets for a developer, ADR-0045), B2 dashboard, B3 AI usage and cost, B4 revenue and profit (ADR-0038), B5 users list and B6
user detail and actions (ADR-0037), B7 reported messages (ADR-0040), B8 settings (ADR-0039), B9 team
(ADR-0041), B10 audit log, B12 plans as time passes, B13 report downloads (ADR-0042) (ADR-0030), a user's payments and refunds (ADR-0050) — `src/shree/admin/`, migrations 0011 and
0023–0053. **Sample data:** B11 AWS cost (until AWS is connected). **Not yet:** B12's Passes tab and pass actions (complimentary, extend, end,
part refund, GST receipt) · Screens: PRD v0.6 B1–B13 · Rules: ADR-0018 (no chat content), ADR-0024 (business
reporting), `docs/data/database-design.md`, app API rules in `contract.md` §1 where not overridden here.

Base URL `https://admin-api.<domain>/admin/v1`. Separate service from the app API, **its own database role
with no access to chat or memory tables**. It reads what the screens count through column grants and
read-only policies (migration 0023, ADR-0037): never an email (only masked), key, token, phone code or
any message or memory text. It changes users only through single-purpose functions (suspend, log out,
queue a deletion).

---

## 1. Rules

| Rule | Detail |
|---|---|
| Format | The app API's envelope (ADR-0035, `contract.md` §1.2). Success: `{ "status": true, "message": "Plans loaded.", "data": … }`; error: `{ "status": false, "code": "…", "message": "…", "data": {…} \| null }`. `message` is a friendly sentence the panel may show; the panel decides by `code`. **The examples below show `data` only.** Nothing answers `204`: a call with nothing to return answers `200` with `data: null` |
| Test panel | `/panel` on the admin service (local and staging, never production): every screen below as web pages in Rose Ember, using only this API (`docs/modules/test-admin-panel.md`) |
| Swagger | `/docs` on the admin service (spec at `/openapi.json`) on local and staging, never production. Sign in with `/auth/login` and `/auth/verify-otp` there (the browser keeps the cookie), then paste `csrf_token` into "Authorize" for changes. The same spec is `docs/api/admin-openapi.json` for the panel's developer (a test keeps it current). **Swagger shows only real answers:** every JSON answer has written examples recorded from the server (`src/shree/admin/answer_examples.json`, names and emails made up), every field an answer lists is always there (`null` when empty), and the request Swagger fills in is one the server accepts (`tests/unit/test_admin_swagger.py` checks all three for every endpoint) |
| Session | `HttpOnly; Secure; SameSite=Strict` cookie `shree_admin`; idle timeout 30 min, absolute 12 h |
| CSRF | Every `POST`/`PATCH`/`PUT`/`DELETE` sends `X-CSRF-Token` (value from login / `GET /account/profile`) |
| CORS | Only the admin panel's origin |
| Permissions | Per screen, `view` or `change` (ADR-0044, `admin.permissions`). Owners may do everything; `admin` and `viewer` are presets the owner adjusts per person. Each endpoint needs its screen's view (reads) or change (writes); the team screen is owners only. Others get `403 forbidden_role`. `GET /account/profile` answers what the signed-in admin may do |
| Audit | Every change, every login and every download writes `admin_audit_log` (who, what, before → after, reason, IP) |
| Reason | Endpoints marked **reason** require `"reason": "…"` (5–500 characters), stored in the audit log |
| Personal data | Users appear by ID and **masked email** (`mo***@gmail.com`) only. No endpoint returns message text, memory facts, notes of other users or keys — except a reported message (B7) |
| Money | Rupees in paise (integers); AI and AWS costs in USD as decimal strings (`"12.48311200"`) to keep precision |
| Market | The business screens (dashboard, AI usage, revenue, users, plans, reported messages, downloads) take `?market=india`, `?market=overseas` or `?market=all` (ADR-0047; anything else `422`). `all`, or leaving it out: both markets together, and the summary endpoints (`/dashboard`, `/ai-usage`, `/revenue`) add `by_market` with the same headline figures for each market (null when one market is asked for). A user's market is decided at sign-up (B6); a plan's when it is created (B12); an order belongs to its plan's market. Every response says which it shows in `market` (`india`, `overseas` or `all`) |
| Dates | `from`/`to`/`month` as `YYYY-MM-DD` / `YYYY-MM`, in IST (India Standard Time) for reports |
| Lists | `{ "items": [...], "next_cursor": "…", "total": 1234 }`; `limit` 1–200 (default 50) |
| Errors | Same shape as the app API (`contract.md` §1.2); every endpoint lists in Swagger exactly the codes it answers, with their messages |

**Admin error codes** (in addition to the app API's `bad_request`, `not_found`, `validation_failed`,
`rate_limited`, `request_too_large`, `internal_error`, and for sign-in `code_invalid` (wrong, used or
expired emailed code) and `email_unavailable` (the code couldn't be emailed)). The message is the default the panel may show:

| HTTP | `code` | When | Message |
|---|---|---|---|
| 401 | `session_expired` | No or expired session → login page | Your session has ended. Please sign in again. |
| 401 | `invalid_credentials` | Wrong email or password (never says which) | Wrong email or password. |
| 401 | `login_token_expired` | More than 10 minutes between password and code | That took too long. Please sign in again. |
| 403 | `forbidden_role` | No permission for this screen or change (ADR-0044) | You don't have permission for this. |
| 403 | `csrf_invalid` | Missing or wrong `X-CSRF-Token` | Please reload the page and try again. |
| 409 | `last_owner` | Would remove or demote the last active owner | The team needs at least one owner. |
| 409 | `invite_already_used` | Inviting someone who is already active or turned off | This person is already on the team. |
| 409 | `code_taken` | Creating a plan whose `code` exists | A plan with this code already exists. |
| 423 | `account_locked` | 5 failed logins; `data.locked_until` | Too many failed attempts. Try again in 15 minutes. |
| 403 | `password_change_required` | Signed in with the emailed temporary password: only `GET /account/profile`, `POST /account/change-password` and `POST /auth/logout` work until they choose their own (ADR-0051) | Choose your own password first. |
| 401 | `temporary_password_expired` | The right temporary password, after its 48 hours (told only to whoever knew it) | Your temporary password has expired. Ask an owner to send a new one. |

A test keeps this table identical to `shree.admin.errors`. Added with the screens that need them:
`409 refund_exceeds_payment` (refunds) and `502 payment_provider_error` (the app API's, for Razorpay
calls).


---

## 2. Endpoints by screen

### B1 · Sign-in and my account

Two groups, named like the app API's (`/v1/auth/email/verify-otp`, `/v1/user/profile`; founder,
2026-12-03): **auth** to sign in and out, **account** for the signed-in admin's own profile and
password (Swagger shows them first; ADR-0044, ADR-0051). There is no separate "send OTP" call:
`/auth/login` emails the OTP only once the password is right, so nobody can make the server email an
admin, or learn who is one, from an address alone. The OTP field is `code`, as in the app API.

| Group | Step | Endpoint | Gives |
|---|---|---|---|
| auth | 1 of 2 | `POST /auth/login` (email, password) | checks the password, emails a 6-digit OTP; `login_token` (10 minutes) |
| auth | — | `POST /auth/resend-otp` (`login_token`) | a new OTP by email (every 30 seconds at most) |
| auth | 2 of 2 | `POST /auth/verify-otp` (`login_token`, `code`) | the session cookie, permissions and `csrf_token` |
| auth | — | `POST /auth/logout` | this browser signed out |
| account | — | `GET /account/profile` | who is signed in, what they may do, a fresh `csrf_token` (call when the panel opens) |
| account | — | `PATCH /account/profile` (`name`) | my own name changed (audited) |
| account | — | `POST /account/change-password` | a new password (needs the current one); after a temporary password, required first |

**Getting in (ADR-0051):**
- **First owner:** made on the server with `python -m shree.admin.owner create --name … --email …`.
  The server makes a temporary password and emails it with the panel's address; nobody types or
  sees it on the server. A test server without email prints it once; the live server creates
  nothing unless the email goes out.
- **Everyone else:** an owner invites them from the team screen (B9) with name, email and
  permissions. They're emailed their sign-in email and a temporary password.
- **The temporary password:** works for 48 hours, like any password, then
  `401 temporary_password_expired` (an owner resets to send a new one). After the code,
  `must_change_password` is true: every call except `GET /account/profile`, `POST /account/change-password` and
  `POST /auth/logout` answers `403 password_change_required`, until they choose their own with
  `POST /account/change-password` (the temporary one as `current_password`). They're then `active`, and the
  temporary password stops working.
- **Every sign-in:** email and password, then a 6-digit code emailed to them. There's no
  authenticator app. The name is for display only.

**The code:**
- It works once, for 5 minutes. A new code replaces the old one.
- It's stored only as an HMAC under `ADMIN_SECRETS_KEY`, tied to the admin. It's never logged or
  audited.
- **Test servers without email** (`EMAIL_SENDER=dev`) answer it as `dev_code` so the test panel can
  show it. A server in production without email refuses to sign in (`503 email_unavailable`).

**Lock and audit:** five wrong passwords or codes in a row lock the account for 15 minutes
(`423 account_locked`). Every sign-in, failure, password change and sign-out is audited.

**Session:** the cookie is `Path=/admin/v1`. The CSRF token is an HMAC of the session, so it survives
reloads via `GET /account/profile`.

#### `POST /auth/login` — sign-in, step 1 of 2 · anyone · 10/min per IP
Request:
```json
{ "email": "founder@shree.app", "password": "…" }
```
Response `200` (message "We emailed you a 6-digit code…"):
```json
{ "login_token": "lt_…", "expires_at": "2026-10-23T10:10:00Z", "sent_to": "f•••@shree.app",
  "dev_code": null }
```
Errors: `invalid_credentials`, `account_locked`, `temporary_password_expired`, `email_unavailable`
(the code couldn't be sent), `rate_limited` (3 codes a minute per admin).

#### `POST /auth/resend-otp` — sign-in, a new code · anyone with a `login_token`
Request: `{ "login_token": "lt_…" }` · Response `200`: the same body as `/auth/login`, with a new
token. The earlier code stops working. Errors: `rate_limited` (within 30 seconds of the last code),
`login_token_expired`, `account_locked`, `temporary_password_expired`, `email_unavailable`.

#### `POST /auth/verify-otp` — sign-in, step 2 of 2 · anyone with a `login_token`
Request:
```json
{ "login_token": "lt_…", "code": "123456" }
```
Response `200` (sets the session cookie):
```json
{ "admin": { "id": "0192…", "name": "Asha", "email": "asha@shree.app", "role": "admin",
             "permissions": { "revenue": "view", "users": "change" },
             "must_change_password": false },
  "csrf_token": "csrf_…" }
```
`permissions` is what this admin may do. A screen that isn't listed is hidden; an owner gets every
screen. `must_change_password: true` (signed in with the temporary password): show only "choose your
password". Errors: `code_invalid` (wrong, used or expired), `login_token_expired`, `account_locked`,
`temporary_password_expired`.

#### `GET /account/profile` — any signed-in admin (also on the temporary password)
Response `200`: the same body as `/auth/verify-otp` (used when the panel loads).

#### `PATCH /account/profile` — change my name · any signed-in admin who has chosen their own password · audited (`admin.rename`)
Request: `{ "name": "Monik D" }` (1–60 characters after trimming spaces, no control characters).
Response `200` ("Name saved."): the same body as `GET /account/profile`, with the new name. The team
screen and the audit log show the new name, older entries too. The email can't be changed here (an
owner invites the new address). Errors: `validation_failed`, `csrf_invalid`,
`password_change_required`.

#### `POST /account/change-password` — change my password · any signed-in admin (also on the temporary password) · 10/min per IP
Request:
```json
{ "current_password": "…", "new_password": "…" }
```
Response `200` ("Password changed. You're signed out everywhere else."), `data: null`.
- **Proof:** the current password. Wrong ones count toward the 15-minute lock, so a stolen session
  can't guess it.
- **Sessions:** every other session of this admin ends; this one stays signed in.
- **Rules:** 12–128 characters, not a common password, not containing the email's name, and not the
  current password.
- **After a temporary password:** `current_password` is the emailed one; they turn `active` and it
  stops working.

Errors: `invalid_credentials` (current password wrong), `account_locked`, `validation_failed`.

#### `POST /auth/logout` — any signed-in admin
Request: no body. Response `200`, `data: null`; the cookie is cleared.

#### Forgot password
There's no public "forgot password" page (ADR-0041):
- **Someone on the team:** an owner clicks "Reset access" on the team screen
  (`POST /team/{admin_id}/reset`, B9). The person is emailed a new temporary password and chooses
  their own at the next sign-in.
- **The last owner:** runs `python -m shree.admin.owner password --email …` on the server. It
  emails a new temporary password (printed once on a test server without email) and ends their
  old password, lock and sessions.

**Tables (B1):** `admin_users`, `admin_sessions`, `admin_audit_log`.

### B2 · Dashboard

**Built (ADR-0037).**

#### `GET /dashboard?from=2026-10-23&to=2026-11-21&market=` — Dashboard: view
`from` / `to` are India dates; the default is the last 30 days up to today; at most 366 days
(`422 validation_failed` with the reason in `message` and the rule: `after_to` "The start date is after
the end date.", `future` for an end date after today, `too_long` over 366 days). Response `200`
(`message`: "Dashboard loaded."):
```json
{
  "range_from": "2026-10-23", "range_to": "2026-11-21", "market": "all",
  "kpis": {
    "total_users": 4210, "signups_today": 38, "signups_in_range": 912,
    "daily_active_users": 1320, "monthly_active_users": 3050,
    "messages_today": 18450, "messages_per_active_user": 13.9, "avg_session_minutes": 21.4,
    "ai_cost_today_usd": "41.20000000", "ai_cost_per_active_user_usd": "0.03121212",
    "live_passes": 610, "passes_sold_in_range": 1480
  },
  "by_market": { "india": { "total_users": 3990, "…": "the same kpis" },
                 "overseas": { "total_users": 220, "…": "the same kpis" } },
  "daily": [ { "date": "2026-11-20", "active_users": 1290, "messages": 17900, "signups": 35,
               "ai_cost_usd": "40.10000000" } ],
  "activity_groups": { "active": 1800, "cooling": 900, "inactive": 700, "dormant": 410, "never_started": 400 },
  "retention": [ { "signup_week": "2026-11-16", "users": 210, "day_1": 0.62, "day_7": 0.41, "day_30": null } ],
  "splits": {
    "gender": { "male": 3100, "female": 1110 },
    "reply_language": { "english": 0.38, "hinglish": 0.62 },
    "market": { "india": 3990, "overseas": 220 }
  }
}
```
Definitions:
- **Days** are India days (IST).
- **Messages** are the ones users sent.
- **Active** means the user sent a message that day; monthly means in the last 30 days.
- **Session:** messages less than 30 minutes apart.
- **Activity groups** (ADR-0024): by the last message. Active ≤ 7 days, cooling 8–30, inactive 31–90,
  dormant 90+. Never started means fewer than 3 messages in the chat (theirs and Shree's,
  `users.message_count`).
- **Retention:** the share of each weekly signup group who sent a message 1, 7 and 30 days after
  their signup day. It is null until that day has come.
- **Market** is the user's saved market (ADR-0047). With `market` set, every figure, chart and split counts only that market's users; `by_market` is null.
- **Reply language** is the share of replies in the range.
- **Not here yet:** revenue and profit come with B4 (and viewers won't see them). `live_passes` is
  the passes running now (ADR-0030: passes, not subscriptions).

**Tables:** `users` (no emails), `message_activity` (view), `chat_turns`, `llm_usage`, `passes`.

### B3 · AI usage & cost

**Built** (no migration: the grants of 0023).

#### `GET /ai-usage?from&to&market` — AI usage: view
`from` / `to` as for the dashboard (India dates, last 30 days by default, ≤ 366 days). Response `200`
(`message`: "AI usage loaded."):
```json
{
  "range_from": "2026-10-23", "range_to": "2026-11-21", "market": "all",
  "by_market": { "india": { "cost_today_usd": "38.10000000", "…": "the same tiles" },
                 "overseas": { "cost_today_usd": "3.10000000", "…": "the same tiles" } },
  "tiles": { "cost_today_usd": "41.20000000", "cost_this_month_usd": "980.55000000",
             "cost_in_range_usd": "1210.40000000", "cost_per_message_usd": "0.00223000",
             "cost_per_reply_worst_5pct_usd": "0.00910000",
             "cache_hit_rate": 0.41, "first_reply_p95_ms": 2900 },
  "all_time": { "input_tokens": 912000000, "cached_input_tokens": 370000000, "output_tokens": 61000000,
                "cost_usd": "6120.40000000", "avg_cost_per_user_usd": "1.45000000",
                "deleted_accounts_cost_usd": "88.10000000" },
  "daily": [ { "date": "2026-11-20", "input_tokens": 30100000, "cached_input_tokens": 12000000,
               "output_tokens": 2010000, "cost_usd": "40.10000000" } ],
  "by_purpose_model": [ { "purpose": "chat", "model_ref": "google:gemini-3.5-flash-lite", "is_fallback": false,
                          "calls": 512000, "input_tokens": 790000000, "cached_input_tokens": 320000000,
                          "output_tokens": 50000000, "cost_usd": "5000.10000000" } ],
  "speed": { "first_reply_p50_ms": 1300, "first_reply_p95_ms": 2900 },
  "quality": { "replies": 520000, "fallback_rate": 0.004, "error_rate": 0.0011, "cut_rate": 0.002 }
}
```
Definitions (each null when there's nothing to divide by):
- **Cost per message:** AI cost in the range (memory work included) ÷ the messages users sent in it.
- **Cache hit rate:** cached input tokens ÷ input tokens in the range.
- **First reply:** time to Shree's first word, over completed replies in the range.
- **Fallback rate:** chat calls the fallback model answered ÷ chat calls.
- **Error rate:** failed replies ÷ replies finished (completed or failed).
- **Cut rate:** completed replies cut at the length cap ÷ completed replies.
- **Average cost per user:** the AI cost of current accounts ÷ current accounts.
- **Deleted accounts:** the cost of calls whose account was deleted. The usage row stays, with no
  user.

In `by_purpose_model`, `purpose` is `chat`, `memory_extraction` or `consolidation`. The daily rows,
the purpose and model rows and `cost_in_range_usd` add up to the same total.
**Tables:** `llm_usage`, `chat_turns`, `message_activity`, `users` (count).

#### `GET /ai-usage/heaviest?limit=20&market` — AI usage: view
`limit` 1–100. Response `200` (`message`: "Heaviest users loaded."), most costly in the last 30 days first:
```json
{ "items": [ { "user_id": "0192…", "email_masked": "mo***@gmail.com", "plan_code": "week",
               "input_tokens_30d": 1300000, "output_tokens_30d": 81000,
               "input_tokens_all_time": 4100000, "output_tokens_all_time": 260000,
               "cost_30d_usd": "3.10000000", "cost_all_time_usd": "9.82000000" } ] }
```
`plan_code`: the plan they are on now (their live pass's, or `free`). Opening a user goes to B6.
**Tables:** `llm_usage`, `admin_user_emails`, `passes`.

### B4 · Revenue & profit

**Built for passes (ADR-0038, migration 0024).** Revenue: view to read, change for other costs and
rates (ADR-0044); without it `403 forbidden_role`. The viewer preset has no money.

#### `GET /revenue?month=2026-11&market` — Revenue: view
`month` is an India month (`YYYY-MM`, the current one by default). Response `200` (`message`:
"Revenue loaded."):
```json
{
  "month": "2026-11", "market": "all", "currency": "INR",
  "by_market": {
    "india": { "currency": "INR", "gross_minor": 8920000, "net_revenue_minor": 7100000,
               "ai_cost_minor": 2900000, "other_costs_minor": 0, "profit_minor": 4200000,
               "included": ["ai"], "…": "the same waterfall, in rupees" },
    "overseas": { "currency": "USD", "gross_minor": 4619, "gst_minor": 0, "fees_minor": 164,
                  "net_revenue_minor": 4455, "ai_cost_minor": 131, "profit_minor": 4324,
                  "…": "the same waterfall, in US dollars" } },
  "tiles": { "passes_sold": 1480, "buyers": 610, "new_buyers": 140, "repeat_buyers": 470, "signups": 912,
             "free_to_paid_conversion": 0.071, "revenue_per_buyer_minor": 12280, "profit_margin": 0.34 },
  "waterfall": { "currency": "INR", "gross_minor": 9308458, "gst_minor": 1360680, "fees_minor": 214500,
                 "fees_estimated": 3, "refunds_minor": 0, "net_revenue_minor": 7474666,
                 "ai_cost_usd": "357.90000000", "ai_cost_minor": 3009939,
                 "aws_cost_minor": null, "other_costs_minor": 1500000, "profit_minor": 2964727,
                 "usd_inr": "84.1000", "fx_month": "2026-11",
                 "included": ["refunds", "ai", "other"] },
  "monthly": [ { "month": "2026-10", "net_revenue_minor": 6100000, "total_cost_minor": 4300000,
                 "profit_minor": 1800000 } ],
  "by_plan": [ { "plan_code": "day", "name": "1 day", "currency": "INR", "passes_sold": 900,
                 "net_revenue_minor": 5200000, "ai_cost_usd": "120.00000000", "ai_cost_minor": 1009200,
                 "margin": 0.81 },
               { "plan_code": "day_intl", "name": "1 day", "currency": "USD", "passes_sold": 15,
                 "net_revenue_minor": 4455, "ai_cost_usd": "1.31000000", "ai_cost_minor": 131,
                 "margin": 0.97 } ],
  "by_provider": [ { "store": "google_play", "provider": "razorpay", "currency": "INR",
                     "passes_sold": 420, "gross_minor": 3360000, "fees_minor": 392700,
                     "refunds_minor": 6780, "net_revenue_minor": 2448120 } ],
  "google_reports_overdue": 0
}
```
**Currencies (ADR-0047):** every `…_minor` amount is in the smallest unit of the `currency` next to
it: paise for `INR`, cents for `USD`.
- **India** (`market=india`): everything in rupees, AI cost converted at the month's rate.
- **Overseas** (`market=overseas`): everything in US dollars, AI cost in dollars as billed, so it
  never needs a rate. No GST on overseas sales.
- **All** (no `market`): `by_market` has each market in its own currency; `waterfall`, `tiles` and
  `monthly` are the rupee total, the overseas dollars converted at the month's rate (each month's
  own rate in `monthly`). Without any rate, the total's money fields are null once there are dollar
  sales. Other costs are entered in rupees and appear only in the total.
- `by_plan`: each plan in its own currency.

How each figure is made:
- **A pass sold** is a paid order whose `paid_at` falls in the month, refunded since or not. **Test
  purchases** (Apple sandbox, Google Play testers) never count (ADR-0050).
- **GST** is taken out of each price at its plan version's rate (18%: price × 18/118).
- **Fees, by who took the money** (ADR-0050): Apple and Google Play keep **15%** of the price before
  GST; Razorpay's own fee, read just after each payment (2.36% in India, 3.54% overseas when it
  couldn't be read), plus Google's **11%** on a sale through Google's choice screen. Store fees are
  worked out on our price (a store's price point can differ a little); `fees_estimated` counts every
  fee not read from the provider. Razorpay states a dollar payment's fee in rupees: it is stored in
  cents at that payment's own rate.
- **Refunds** count in the month they happen, before GST (the GST comes back); the sale stays in its
  own month. `included` lists `refunds`.
- **Net revenue** = gross − GST − fees − refunds.
- **AI cost** is converted at the month's rate (`fx_month`: its own, or the newest earlier month's).
  With no rate at all, the rupee `ai_cost_minor` and `profit_minor` are null.
- **Profit** = net revenue − AI cost − other costs. `included` lists what it takes off: AWS joins with
  B11.
- **`by_provider`**: per store and who took the money, each in its own currency: passes, what buyers
  paid, fees, refunds, net revenue.
- **`google_reports_overdue`**: sales through Google's choice screen still not reported to Google 12
  hours after payment (Google requires 24). 0 normally; the panel shows a warning otherwise.
- **Buyers:** new means their first paid order was this month. Conversion is the share of this
  month's signups who bought by its end.
- **`monthly`** covers the last 12 months up to `month`.
- **One market** (`market` set, or each entry of `by_market`): sales are that market's plans', AI
  cost and signups that market's users'. Other costs (people, tools, marketing) are shared and belong
  to no market, so they are 0 and left out of `included`: profit there is net revenue minus that
  market's AI cost, its contribution. The full profit is only in the all-markets view.
- **`by_plan`:** each plan's AI cost is for calls made while a user held that plan's pass. The rest,
  deleted accounts included, is `free`.

**Tables:** `orders`, `plan_versions`, `plans`, `passes`, `users` (counts), `llm_usage`, `other_costs`,
`fx_rates`.

#### `GET /other-costs?month=2026-11` — Revenue: view
Response `200` (`message`: "Other costs loaded."):
```json
{ "items": [ { "id": "0192…", "month": "2026-11", "name": "Designer", "category": "people",
               "amount_paise": 4000000, "created_by": "Monik", "updated_at": "…" } ],
  "total_paise": 4000000 }
```

#### `POST /other-costs` — Revenue: change · audited
Request:
```json
{ "month": "2026-11", "name": "Designer", "category": "people", "amount_paise": 4000000 }
```
`category`: `people` \| `marketing` \| `tools` \| `other`; `name` 1–80 characters; amount > 0.
Response `201` ("Cost added."): the item as in the list.

#### `PATCH /other-costs/{id}` — Revenue: change · audited
Request: any of `name`, `category`, `amount_paise` (at least one). Response `200` ("Cost saved."): the
item. `404 not_found` for an unknown ID.

#### `DELETE /other-costs/{id}` — Revenue: change · audited
Response `200` ("Cost deleted."), `data: null`. **Tables (cost endpoints):** `other_costs`,
`admin_audit_log`.

#### `GET /fx-rates` — Revenue: view
Response `200`: `{ "items": [ { "month": "2026-11", "usd_inr": "84.1000", "source": "RBI reference rate",
"updated_by": "Monik", "updated_at": "…" } ] }`, newest first.

#### `PUT /fx-rates/{month}` — Revenue: change · audited
Request: `{ "usd_inr": "84.10", "source": "RBI reference rate" }` (0 < rate ≤ 1000, 4 decimals). Response
`200` ("Exchange rate saved."): the saved month as `GET /fx-rates` lists it, `updated_by` (you) and
`updated_at` included. **Tables:** `fx_rates`, `admin_audit_log`.

### B5 · Users list

**Built (ADR-0037).**

#### `GET /users?market` — Users: view
Query:
- `query`: an **exact** user ID or an **exact** email. Anything partial is `422 validation_failed`
  (rule `exact_id_or_email`), so nobody can browse emails. An unknown email gives an empty page.
- Filters: `group` (`active` \| `cooling` \| `inactive` \| `dormant` \| `never_started`), `status`
  (`active` \| `suspended`), `plan` (the live pass's plan code, or `free`), `gender`, `signed_up_from`,
  `signed_up_to` (India dates).
- Sorting and paging: `sort` (`signed_up_at` \| `last_active_at` \| `messages` \| `cost_30d` \|
  `cost_all_time`, default `signed_up_at`), `order` (`asc` \| `desc`, default `desc`), `cursor`,
  `limit` (1–200, default 50).

Response `200` (`message`: "Users loaded."):
```json
{
  "items": [ { "id": "0192…", "email_masked": "mo***@gmail.com", "signed_up_at": "…", "last_active_at": "…",
               "activity_group": "active", "plan_code": "day", "messages": 1450,
               "input_tokens": 4100000, "output_tokens": 260000,
               "cost_30d_usd": "3.10000000", "cost_all_time_usd": "9.82000000",
               "status": "active", "gender": "male" } ],
  "next_cursor": "WyIyMDI2LTEx…", "total": 4210
}
```
`messages` counts the whole chat, theirs and Shree's. Emails are masked for every role.
**Tables:** `users` (listed columns), `admin_user_emails` (view), `passes`, `plan_versions`, `plans`,
`llm_usage`.

### B6 · User detail and actions

**Built (ADR-0037)**, except complimentary passes (with B12's pass actions).

#### `GET /users/{user_id}` — Users: view
Response `200` (`message`: "User loaded."), or `404 not_found`:
```json
{
  "account": { "id": "0192…", "email_masked": "mo***@gmail.com", "name": "Monik", "gender": "male",
               "signed_up_at": "…", "status": "active", "onboarded": true,
               "returned_after_deletion": false, "market": "india", "country": "IN" },
  "consent": { "age_18_plus_at": "…", "terms_version": "2026-11-19-draft", "privacy_version": "…",
               "accepted_at": "…" },
  "activity": { "messages": 1450, "last_active_at": "…", "activity_group": "active", "reports_filed": 1,
                "devices": [ { "platform": "android", "device_model": "Pixel 8",
                               "last_seen_at": "…", "logged_in": true } ] },
  "plan": { "plan_code": "day", "pass_name": "1 day", "pass_source": "purchase",
            "pass_starts_at": "…", "pass_ends_at": "…", "passes_bought": 3, "paid_so_far_paise": 24000,
            "paid_so_far_cents": 0, "messages_used": 160, "message_limit": 600 },
  "figures": { "cost_30d_usd": "3.10000000", "cost_all_time_usd": "9.82000000",
               "cost_per_message_usd": "0.00677241", "cache_hit_rate": 0.4312,
               "input_tokens": 4100000, "cached_input_tokens": 1768000, "output_tokens": 260000 }
}
```
On the free plan `plan_code` is `free` and the pass fields are null. `country` is the ISO code of the
phone's timezone at sign-up (`Asia/Kolkata` → `IN`, ADR-0047), null when the phone sent none or a zone
of no one country (`UTC`). No message, memory or full email is anywhere in it.
**Tables:** `users`, `admin_user_emails`, `consents`, `devices`, `refresh_tokens` (live or not),
`message_reports` (count), `passes`, `orders`, `llm_usage`.

#### `GET /users/{user_id}/usage?period=today|7d|30d|all` — Users: view
`today` is the India day; the default is `30d`. Response `200` (`message`: "Usage loaded."):
```json
{
  "period": "all", "since": null,
  "rows": [
    { "purpose": "chat", "calls": 980, "input_tokens": 3600000, "cached_input_tokens": 1500000, "output_tokens": 240000, "cost_usd": "8.90000000" },
    { "purpose": "memory", "calls": 37, "input_tokens": 500000, "cached_input_tokens": 0, "output_tokens": 20000, "cost_usd": "0.92000000" },
    { "purpose": "total", "calls": 1017, "input_tokens": 4100000, "cached_input_tokens": 1500000, "output_tokens": 260000, "cost_usd": "9.82000000" }
  ],
  "daily": [ { "date": "2026-11-20", "cost_usd": "0.41000000" } ]
}
```
`memory` = extraction + consolidation; a purpose with no calls is left out (`total` is always there).
**Tables:** `llm_usage`.

#### Actions — Users: change · **reason**
Each is audited (`user.suspend`, `user.unsuspend`, `user.logout_all`, `user.delete`) with before,
after and the reason. Each also closes the user's open chats at once (code 4003), through the live
chat channel.

| Endpoint | Request | Response | What the user sees |
|---|---|---|---|
| `POST /users/{user_id}/suspend` | `{ "reason": "…" }` | `200` the user detail | At once: every call answers `403 account_suspended`; refresh and sign-in are refused. Sessions are kept |
| `POST /users/{user_id}/unsuspend` | `{ "reason": "…" }` | `200` the user detail | The app works again with the same login |
| `POST /users/{user_id}/logout-all` | `{ "reason": "…" }` | `200`, `data: null` | Every phone is signed out (`401 token_invalid`) |
| `POST /users/{user_id}/market` (**owners**) | `{ "market": "overseas", "reason": "…" }` | `200` the user detail | Their plans and prices switch to that market at once (ADR-0047); audited `user.market` |
| `POST /users/{user_id}/delete` | `{ "confirm": "DELETE", "reason": "…" }` | `200` `{ "data_request_id": "…", "status": "queued" }` | Suspended at once, then deleted within ~10 s by the app API, the same deletion as `DELETE /v1/user/delete` (fingerprint, Apple revoke). Asking again returns the same request. Irreversible |
| `POST /users/{user_id}/complimentary` | `{ "plan_code": "day", "days": 30, "reason": "…" }` | `201` the user detail | Not built yet (with B12's pass actions): a free pass |

Errors: `404 not_found` (no such user), `403 forbidden_role` (without Users: change), `403 csrf_invalid`,
`422 validation_failed` (reason under 5 characters, or no `confirm`).
**Tables:** `users` and `refresh_tokens` and `devices` (through `admin_set_user_status`,
`admin_end_sessions`), `data_requests` (`admin_request_deletion`), `admin_audit_log`.

### B7 · Reported messages

**Built (ADR-0040, ADR-0045; migrations 0026, 0029, 0053).** Reported messages: view to read,
change to work on a report (ADR-0044); without it `403 forbidden_role`.

**Who does what (ADR-0045 §9):**

| Role | Tickets they see | What they may do |
|---|---|---|
| Owner, admin | all | assign, reassign, unassign, reopen; status and comment |
| Developer | only those assigned to them (list, ticket, download) | status and comment on their own tickets |
| Viewer (if given view) | all, read only | nothing |

- **Refusals:** someone who doesn't hand tickets out gets `403 forbidden_role`:
  - "Only owners and admins can assign, unassign or reopen a ticket." for `assigned_to`, status
    `new` or reopening;
  - "This ticket isn't assigned to you." for someone else's ticket.

**Each report is a ticket:**
1. **`new`** when a user reports.
2. **`assigned`:** someone with Reported messages: change (usually the **developer** preset) is
   assigned. Choosing an assignee for a new report moves it here, and they're emailed a link (never
   the reported text).
3. **`in_progress`** while they work on it.
4. **Closed** as **`fixed`** or **`wont_fix`**. Closing needs a comment on what was changed, or why
   not. `reviewed_by` and `reviewed_at` then say who closed it, and when. **Whoever assigned it is
   emailed** (unless they closed it themselves), never with the reported text.

**History:** every event is kept on the ticket, oldest first, with who and when (`history`, table
`report_notes`); nothing in it is ever changed or deleted. Each event has a `kind`:
- `assigned` (to `assigned_to`, or unassigned);
- `status` (moved to `status`);
- `comment`;
- `closed` (as `status`, with the resolution in `text`);
- `reopened` (with the reason in `text`).

**Closed tickets are locked.** While `fixed` or `wont_fix`, a report answers its `resolution` (the
last close and its comment), and `PATCH` is refused ("This ticket is closed. Reopen it to change
it."). Reopening (`POST /reports/{id}/reopen`, owners and admins) needs a reason and who works
on it.
- It goes back to `assigned`, to whoever is chosen; they're emailed.
- `times_closed` and `times_reopened` count how often.

**The email link** is the real panel's ticket page, `{ADMIN_PANEL_ORIGIN}/reported-messages/{id}`
(on test servers without it, the test panel's).


Unassigning an open ticket sends it back to `new`. Someone assigned who loses access (turned off or
removed on the team screen) gives their open tickets back to `new`.

#### `GET /reports?status=&reason=&mine=&market=&cursor&limit` — Reported messages: view
`status`: `new` \| `assigned` \| `in_progress` \| `fixed` \| `wont_fix`, or the groups `open`
(assigned, in progress) and `resolved` (fixed, won't fix); `reason`: one of the app's
report reasons; `mine=true`: only those assigned to me (always on for a developer); `limit` 1–200. Response `200` (`message`:
"Reports loaded."), newest first:
```json
{ "items": [ { "id": "0192…", "created_at": "…", "reason": "inappropriate_sexual", "status": "assigned",
               "model_ref": "google:gemini-3.5-flash-lite", "persona_version": "v2-compact",
               "assigned_to_id": "0192…", "assigned_to": "Jay",
               "assigned_at": "…", "times_closed": 1, "times_reopened": 1 } ],
  "next_cursor": null, "total": 3 }
```
The list carries no text.

#### `GET /reports/assignees` — Reported messages: change
Who a report can be assigned to: active team members who may change reports.
```json
{ "items": [ { "id": "0192…", "name": "Jay", "role": "developer" } ] }
```

#### `GET /reports/{report_id}` — Reported messages: view · audited (`report.open`)
Response `200` (`message`: "Report loaded."): the row above plus
```json
{ "reported_text": "the one reported Shree message", "note": "the user's note or null",
  "reviewed_by": "Jay", "reviewed_at": "…",
  "resolution": { "status": "fixed", "by": "Jay", "at": "…", "text": "Persona v7 checks the city" },
  "history": [
    { "created_at": "…", "by": "Monik", "kind": "assigned", "status": "assigned",
      "assigned_to": "Jay", "text": null },
    { "created_at": "…", "by": "Jay", "kind": "status", "status": "in_progress",
      "assigned_to": null, "text": null },
    { "created_at": "…", "by": "Jay", "kind": "comment", "status": null, "assigned_to": null,
      "text": "Found it: memory slip" },
    { "created_at": "…", "by": "Jay", "kind": "closed", "status": "fixed", "assigned_to": null,
      "text": "Persona v7 checks the city" } ] }
```
- `resolution` is null while the ticket is open.
- The reported message and the note are the **only** chat content any admin can see (ADR-0018). They
  are opened with `REPORTS_KEY`, which the admin service must have.
- The user who reported it is not shown anywhere.
- `404 not_found` for an unknown ID. `500 internal_error` ("Reports can't be opened on this server")
  when the key isn't set.

#### `POST /reports/{report_id}/reopen` — owners and admins with Reported messages: change · audited (`report.reopen`)
Request: `{ "reason": "Users still see the wrong city", "assigned_to": "0192…" }`
- `reason`: 5–1,000 characters, kept in the history.
- `assigned_to` (required): a team member from `/reports/assignees`.

Response `200` ("Ticket reopened." or "…; they've been emailed a link."): the report, now open.
Errors: `422` "Only a closed ticket can be reopened.", `not_assignable`.

#### `PATCH /reports/{report_id}` — Reported messages: change · audited (`report.review`)
Request (any of, at least one):
```json
{ "assigned_to": "0192…", "status": "in_progress", "comment": "Flirt line too strong on 3.5" }
```
- `assigned_to` (owners and admins): a team member from `/reports/assignees`, or `null` to unassign.
- `status`: as above. `comment` ≤ 1,000 characters: added to the history (a comment alone keeps
  the status).

Response `200`: the report with its history. The message says when an email went out ("Report
assigned; they've been emailed a link.", "Report closed; whoever assigned it has been emailed."),
else "Report updated." Errors (`422 validation_failed`, with a clear `message`):
- `not_assignable`: that person can't take reports;
- `required` on `assigned_to`: "Assign it to someone first.", for `assigned`/`in_progress` without
  anyone;
- `required` on `comment`: closing without one;
- `closed` on `status`: the ticket is closed (reopen it first).

The audit row has status and assignee before → after and the comment, never the
reported text. **Tables:** `message_reports` (reports key), `report_notes`, `admin_users` (names),
`admin_audit_log`.

### B8 · Settings

**Built (ADR-0039, migration 0025).** Owners and admins read; only owners change.

#### `GET /settings` — Settings: view
Response `200` (`message`: "Settings loaded."):
```json
{ "items": [
  { "key": "maintenance", "title": "Maintenance", "value": { "on": false },
    "about": "On: every app call answers 'back soon', the app shows its maintenance screen, and open chats close at once",
    "fields": [
      { "path": ["on"], "label": "Maintenance on", "kind": "switch",
        "hint": "The app shows its own maintenance screen", "required": true,
        "max_length": null, "minimum": null, "maximum": null, "unit": null } ],
    "updated_at": "…", "updated_by": "Monik" }, "…"
] }
```
- **`fields` is the form:** one labelled field per value, so the panel shows plain fields, never
  JSON. Each has a `kind`: `switch`, `text`, `long_text`, `number` (with `minimum`, `maximum`,
  `unit`), `version` (`1.2.0`), `link` (https), `address` (`https://host[:port]`, no path),
  `email` or `picture` (`/assets/…` or https;
  the panel offers **Upload…**, see `POST /settings/pictures`).
- **Building the value:** put each field's input at its `path` (an empty path is the value itself).
  An optional field left empty is `null`.
- **`updated_by`** is null for a value set by a migration.

The keys and their values:

| Key | Value | Rules |
|---|---|---|
| `maintenance` | `{ "on": bool }` | A switch only (migration 0046): the app shows its own screen |
| `app_version` | `{ "android": {…}, "ios": {…} }`, each `{ "latest_version", "min_version", "store_url" }` | `x.y.z`; `min_version` ≤ `latest_version`; `store_url` https or null |
| `support_email` | an email or null | |
| `companion` | `{ "name", "label", "about", "hometown", "avatar_url", "photo_url" }` | name 1–30, label 1–40, about 1–200, hometown ≤ 60 or null; pictures `/assets/…` or https |
| `features` | `{ "report_message": bool, "voice_input": bool }` | Apple and email sign-in aren't switches: each server sets them from its setup |
| `share` | `{ "message" }` | 1–300, must contain `{link}` |
| `payments` | `{ "razorpay_on_android": bool }` | Off: Android offers Google Play only on Google's screen (`GET /v1/plans` → `payments.android`); iPhones always use Apple (ADR-0050) |
| `messages_per_minute` | integer | 1–120 |
| `reply_wait_ms` | integer | 500–10,000 |
| `reply_wait_cap_ms` | integer | 1,000–30,000, never below `reply_wait_ms` (rule `cap_below_wait`) |

#### `PATCH /settings/{key}` — Settings: change · **reason**
Request (the whole new value):
```json
{ "value": { "on": true, "message": "Shree is getting a quick makeover. Back soon!" }, "reason": "Deploy" }
```
Response `200` (`message`: "Setting saved. The app uses it now."): the item.
- **Errors:** `404 not_found` for an unknown key; `422 validation_failed` with
  `data.fields[].field` such as `value.android` and the rule; `403 forbidden_role` without
  Settings: change (owners always may; the admin preset has view only).
- **Audit:** `setting.change` with the value before and after.
- **Reaches the app at once:** every app server hears of the change through Postgres, drops its
  cached settings and reads them again. Turning maintenance on also closes every open chat (code
  4503). If a server ever misses the notice, its 30 s cache catches up.

**Tables:** `app_settings`, `admin_audit_log`.

#### `POST /settings/pictures` — Settings: change · audited
Upload a picture for Shree's profile (ADR-0048). Request (the file as base64; this one path takes a
body up to 3 MB):
```json
{ "use": "photo", "image_base64": "/9j/4AAQSkZJRgABAQ…" }
```
`use`: `avatar` (the small round picture) or `photo` (the profile photo).
Response `201` (`message`: "Picture uploaded. Choose it in Shree's profile and save to show it in
the app."):
```json
{ "name": "3f9c0a1b2c3d4e5f6a7b.jpg", "path": "/assets/3f9c0a1b2c3d4e5f6a7b.jpg",
  "content_type": "image/jpeg", "bytes": 48211, "width": 720, "height": 720 }
```
- **Checked by its real content:** JPEG, PNG or WebP only (never SVG), at most 2 MB and 4096 ×
  4096 pixels. It is turned upright and saved again without hidden photo data (location, camera).
- **Square and big enough:** the app shows both as squares or circles, so the picture must be
  square (up to 2% off is trimmed from the centre) and at least the size the app shows: 192 × 192
  for `avatar`, 720 × 720 for `photo`. A bigger one is scaled down to exactly that size.
- **A new name every time**, never reused: phones cache pictures by link, so a new one shows at
  once; old ones stay, so going back is choosing an old path.
- **Not live yet:** put `path` in `companion.avatar_url` or `photo_url` and save that setting
  (with a reason). The app then gets it as a full link (ADR-0048); the panel previews it through
  `GET /settings/pictures/{name}`.
- **Errors:** `422 validation_failed` with `data.fields[0].rule` `not_a_picture`, `too_large`,
  `too_many_pixels`, `not_square` or `too_small` (and a clear message naming the size needed); `413 request_too_large` over 3 MB; `403
  forbidden_role` without Settings: change.
- **Audit:** `picture.upload` with the name, size and dimensions.

#### `GET /settings/pictures/{name}` — Settings: view
The picture itself (`image/jpeg`, `image/png` or `image/webp`, not the envelope), built-in
(`shree-photo-v3.png`) or uploaded, for the panel's preview: the same bytes `/assets/{name}` serves
on the app API. `Cache-Control: private`.
`404 not_found` for an unknown name.

**Tables:** `app_pictures`, `admin_audit_log`.

#### `GET /legal` — Settings: view
The Terms and Privacy in force (ADR-0049). Response `200` (`message`: "Terms and Privacy loaded."):
```json
{ "version": "2026-11-24", "terms": "# Terms of Service\n…", "privacy": "# Privacy Policy\n…",
  "published_at": "2026-11-24T10:15:00Z", "published_by": "Monik",
  "terms_path": "/legal/terms", "privacy_path": "/legal/privacy", "accounts": 1240,
  "notice": { "summary": "We now keep chats for 2 years.", "recipients": 1238, "sent": 400,
              "failed": 2, "skipped": 0, "finished_at": null },
  "history": [ { "version": "2026-11-01", "published_at": "2026-11-01T09:00:00Z",
                 "published_by": null } ] }
```
`published_by` is null for the first draft. `history`: the versions before this one, newest first
(up to 50), for the "Earlier versions" list; their text stays on file because consents point at it. The paths are the pages on the app API. `accounts`:
how many people an email about a new version would go to now (shown next to the tick box).
`notice`: the email about this version and its progress (`failed`: addresses the mailbox refused;
`skipped`: made-up test addresses; `finished_at` null while sending); null when its owner chose not
to email.

#### `POST /legal` — owners only
Publish a new version: in force at once for new consents, `/v1/consent` and the `/legal` pages.
```json
{ "terms": "# Terms of Service\n…", "privacy": "# Privacy Policy\n…", "reason": "Lawyer's text",
  "email_users": true, "summary": "We now keep chats for 2 years." }
```
Response `201` (`message`: "Published. New users see this version now; everyone else is being
emailed.", or without the email "Published. New users see this version now."): the new version, as
`GET /legal`.
- **The email** (`email_users`, default true: the tick box, on by default): everyone who signed up
  before this moment gets "We've updated Shree's Terms and Privacy Policy" with `summary` (required
  while emailing, 1–1,000 characters, plain text) and buttons to the two pages. The worker sends it
  20 a minute, at most `NOTICE_EMAILS_PER_DAY` (1,500) a day from the same mailbox as sign-in codes,
  each person once, and carries on the next day.
- **Both texts** every time, Markdown, 1–25,000 characters each (trimmed); `reason` 5–500. The
  body may be up to 256 KB on this path.
- **A new version, never a change:** named by the day in India (`2026-11-24`; a second that day
  `2026-11-24-2`). Earlier versions stay as they were, so every consent points at the text agreed
  to; a correction is another version.
- **Errors:** `422 validation_failed` (`rule: unchanged` when neither text changed, spaces aside;
  or a length rule); `403 forbidden_role` for anyone but an owner.
- **Audit:** `legal.publish`, before → after version, which texts changed and `emailed`.

**Tables:** `legal_documents`, `legal_notices`, `admin_audit_log`.

#### `GET /models` — Plans: view
Response `200` (`message`: "Models loaded."):
```json
{ "items": [ { "model_ref": "google:gemini-3.5-flash-lite", "label": "Gemini 3.5 Flash Lite", "provider": "google" },
             { "model_ref": "anthropic:claude-haiku-5-5", "label": "Claude Haiku 5.5", "provider": "anthropic" } ] }
```
The reply models an admin may choose for a plan: those marked `plans: true` in `models.yaml`
(ADR-0052), production models only. A plan version with any other model is refused.

### B6 · A user's payments and refunds (Revenue: view / change; ADR-0050)

#### `GET /users/{user_id}/orders` — Revenue: view
The user's orders that took or may take money (`pending`, `paid`, `refunded`), newest first, ≤ 200:
```json
{ "items": [ { "order_id": "0192…", "created_at": "…", "plan_name": "1 day", "store": "google_play",
               "provider": "razorpay", "status": "paid", "amount_minor": 8000, "currency": "INR",
               "paid_at": "…", "refunded_at": null, "refunded_by": null, "is_test": false,
               "pass": { "starts_at": "…", "ends_at": "…", "status": "active" },
               "can_refund": true } ] }
```
`can_refund`: paid through our checkout (Razorpay; the fake one on test servers). App Store and Google
Play sales are refunded by Apple and Google; their notifications remove the pass (steps 5b, 5c).

#### `POST /orders/{order_id}/refund` — Revenue: change · **reason**
`{ "reason": "Charged twice" }`. Refunds the whole payment through Razorpay (5 to 7 working days),
then removes the pass: a running one ends now, a queued one is taken out, the passes after it move
earlier (`refund_order`, migration 0044). Response `200` ("Refunded. …"): the order, `status:
refunded`, `refunded_by: admin`. `422 validation_failed` (`rule: not_refundable`: not paid through
our checkout, or already refunded), `502 payment_provider_error` (Razorpay refused or is down:
nothing refunded), `404`. **Audit:** `order.refund` (target `payment`), the amount and Razorpay's
refund ID. A refunded sale through Google's choice screen is reported to Google by the worker.

### B12 · Passes (Plans: view; changes Plans: change · **reason**)

**Built (founder, 2026-11-27; migration 0050).** No money moves here: a refund is
`POST /orders/{order_id}/refund` (Revenue: change).

#### `GET /passes`
Every pass, newest first: `items[]` `{ id, user_id, email_masked, plan_code, plan_name, source:
purchase | complimentary, state: live | queued | ended | ended_early | refunded, starts_at, ends_at,
store, provider, paid_minor, currency }` (store, provider and paid are null for a complimentary
pass) and `next_cursor`. Filters: `plan`, `state`, `source`, `user_id`, `market`; `cursor`, `limit`
(1–200, 100). `422` for a cursor this API didn't make.

#### `POST /users/{user_id}/passes/give` — **reason**
`{ "plan_code": "day", "reason": "…" }`: a complimentary pass of a plan on sale in the user's market
(the current version's time and messages). It starts now, or when their live pass ends, like a
purchase (`grant_pass`). `201` "Complimentary pass given.": `{ starts_at, ends_at }`. `422`
(`rule: not_sold`), `404`. **Audit:** `pass.give` (target `user`), the plan and the times.

#### `POST /users/{user_id}/passes/extend` — **reason**
`{ "hours": 24, "reason": "…" }` (1–720): their last live or queued pass ends that much later.
`200` "Pass extended.": `{ ends_at }`. `422` (`rule: no_pass`), `404`. **Audit:** `pass.extend`.

#### `POST /users/{user_id}/passes/end` — **reason**
The pass running now stops (`state: ended_early`); queued ones move earlier and start now, with a
fresh message count. `200` "Pass ended.". `422` (`rule: no_pass`: none running), `404`.
**Audit:** `pass.end`.

### B9 · Team & roles (owner only)

**Built (ADR-0041, ADR-0043, ADR-0044, ADR-0051).**
- Every call is owners only (`403 forbidden_role` for the rest).
- Every call is audited (`admin.invite`, `admin.change`, `admin.reset`, `admin.remove`), permissions
  included before → after. A password is never in the log.
- **At most 10 invites and resets an hour** per owner (each emails a temporary password):
  `429 rate_limited` with `Retry-After`.

#### `GET /team/screens`
What a permission can cover, and the presets, for the invite and permission forms:
```json
{ "items": [ { "key": "revenue", "title": "Revenue & profit", "can_change": true },
             { "key": "dashboard", "title": "Dashboard", "can_change": false }, "…" ],
  "presets": { "admin": { "revenue": "change", "settings": "view", "…": "…" },
               "viewer": { "dashboard": "view", "ai_usage": "view", "users": "view",
                           "downloads": "view" } } }
```
The screens are `dashboard`, `ai_usage`, `revenue`, `users`, `reports`, `plans`, `settings`,
`downloads` and `audit`. Where `can_change` is false, only `view` exists. The presets are `admin`,
`viewer` and `developer` (Reported messages: change, plus Dashboard and AI usage: view; ADR-0045). Downloads need Downloads:
view plus view of the screen each report comes from; the privacy reports are owners only.

#### `GET /team`
Response `200` (`message`: "Team loaded."), owners first:
```json
{ "items": [ { "id": "0192…", "name": "Monik", "email": "founder@shree.app", "role": "owner",
               "permissions": { "…": "…" }, "status": "active", "last_login_at": "…",
               "invite_expires_at": null, "created_at": "…" } ] }
```
`status`: `invited` (on the emailed temporary password; `invite_expires_at` is when it stops
working), `active` or `disabled`.

#### `POST /team/invite`
Request: `{ "email": "asha@…", "name": "Asha", "role": "admin", "permissions": { "revenue": "view" } }`
(`permissions` left out: the role's preset; not allowed for owners) · Response `201`:
```json
{ "member": { "id": "0192…", "status": "invited", "invite_expires_at": "…", "…": "…" },
  "emailed": true, "temporary_password": null }
```
- **The email** ("Send invitation"): their sign-in email, a **temporary password** the server makes
  (4 groups of 4, valid 48 hours) and the panel's address (`ADMIN_PANEL_ORIGIN`; on test servers
  without it, the test panel's `/panel`). They sign in with it and the emailed code, then choose
  their own (B1).
- **`emailed`:** `true` when the email went out; then `temporary_password` is `null` and the owner
  never sees it. `false` when the server sends no email (`EMAIL_SENDER` isn't `smtp`), the address
  is a made-up test domain, or the send failed; the `message` says which, and
  `temporary_password` is given **only now**, for the owner to pass on privately.
- **Inviting again** someone still `invited` sends a new temporary password. Someone already
  active or disabled is `409 invite_already_used`: reset their access instead.
- **Errors:** `409 invite_already_used`, `429 rate_limited`, `422 validation_failed`.

#### `PATCH /team/{admin_id}`
Request (one of three): `{ "permissions": { "revenue": "change", "users": "view" } }` (the whole
map; screens left out are hidden), `{ "role": "viewer" }` (also sets that role's preset), or
`{ "status": "disabled" }` / `{ "status": "active" }`. Response `200` ("Team member updated."): the
member.
- **Permissions** apply on their next call. Owners can't be given a map (they may do everything);
  an unknown screen, or `change` on a view-only screen, is `422`.
- **A role change** applies on their next call.
- **Disabling** signs them out at once.
- **Turning access back on** works only for someone who has a password (else `422`, rule
  `not_set_up`: reset to email them one). Someone still `invited` stays `invited` until they choose
  their own password.

Errors: `409 last_owner`, `404 not_found`.

#### `POST /team/{admin_id}/reset`
No body. Use it for a forgotten password. Response `200` (message "Access
reset…"): the same body as an invite.
- **What it clears:** password, sign-in code, lock and sessions; the person is `invited` again.
  Their permissions stay.
- **What it gives:** a new temporary password, emailed like an invite (the email says the old
  password stopped working), with the same `emailed` and `temporary_password`.

Errors: `409 last_owner`, `404 not_found`, `429 rate_limited`.

#### `DELETE /team/{admin_id}`
Response `200` ("Access removed…"), `data: null`: status `disabled`, sessions ended. The row stays for the
audit history. Errors: `409 last_owner`, `404 not_found`.

**One active owner always remains:** demoting, disabling, resetting or removing the last active owner is
`409 last_owner`. **Tables:** `admin_users`, `admin_sessions`, `admin_audit_log`.

### B10 · Audit log

#### `GET /audit?admin_id&action&from&to&cursor&limit` — Audit log: view
Filters, all optional and combined:
- `admin_id`: one person's actions (from `GET /audit/people`);
- `action`: one action (`plan.version`) or a group, the part before the dot (`plan`: every `plan.*`);
- `from` / `to`: India days, both included (`422 validation_failed`, field `from`, when `from` is
  after `to`).

Response `200` (`message`: "Audit log loaded."):
```json
{ "items": [ { "id": 812, "created_at": "2026-11-21T10:04:11+00:00",
               "admin_id": "0192…", "admin_name": "Monik",
               "action": "plan.version", "target_type": "plan", "target_id": "0192…",
               "before": { "price_minor": 8000 }, "after": { "price_minor": 9900 },
               "reason": "Price review", "ip": "203.0.113.7" } ],
  "next_cursor": "811" }
```
Newest first; `next_cursor` is null on the last page and keeps the filters (send them again with it).
`admin_id` and `admin_name` are null for entries made on the server, not by an admin (the
`python -m shree.admin.owner` command). Read-only; nothing can edit or delete it. **Tables:** `admin_audit_log`, `admin_users`.

#### `GET /audit/people` — Audit log: view
Everyone who has been on the team, for the "Who" filter: `{ "items": [ { "id": "0192…", "name":
"Monik", "status": "active" } ] }`, by name. Removed people are listed too (`disabled`): their
entries stay in the log.

### B11 · AWS cost

**Screen built with sample data (founder, 2026-11-26)**: AWS isn't connected yet, so the answer is a
made-up month in the real shape (`sample: true`, `shree.admin.aws_sample`), to settle the design. The
budget is real: the `aws_budget` setting (migration 0049), changed with **Change budget** on the
screen or in Settings (`PATCH /settings/aws_budget`, Settings: change, reason, audited): `{
"production_usd": 175, "staging_usd": 60, "alert_percent": 80 }`, whole US dollars, 1–100,000;
alert 1–100. The daily Cost Explorer sync into `aws_cost_daily` and the owners' email when the
forecast passes the alert come with the AWS account.

#### `GET /aws-cost?month=2026-11&environment=production` — Revenue: view
Response `200` (`message`: "AWS cost loaded."):
```json
{
  "sample": true, "environment": "production", "month": "2026-11",
  "months": ["2026-11", "2026-10", "…"], "data_through": "2026-11-25",
  "tiles": { "month_to_date_usd": "108.90", "forecast_usd": "130.68", "yesterday_usd": "4.41",
             "budget_used": 0.747, "per_active_user_usd": "0.0383",
             "aws_plus_ai_per_active_user_usd": "0.3593" },
  "daily": [ { "date": "2026-11-25", "total_usd": "4.41",
               "services": [ { "service": "Amazon ECS (Fargate)", "usd": "1.38" } ] } ],
  "by_service": [ { "service": "Amazon ECS (Fargate)", "runs": "API, admin and memory workers",
                    "month_to_date_usd": "35.93", "last_month_usd": "45.36", "change": -0.049,
                    "share": 0.33 } ],
  "budget": { "monthly_usd": "175.00", "alert_percent": 80 }
}
```
- `month`: `YYYY-MM`, default this month (India time). `environment`: `production` (default) or
  `staging`. `months`: the month picker's choices, newest first: this month and the 11 before it
  (with AWS connected, the months that have data).
- AWS reports a day late: a month runs up to yesterday (`data_through`); a month not started yet
  has no days, `data_through` and `forecast_usd` null.
- Forecast = month to date / days so far * days in the month; `budget_used` = forecast / budget.
  `change` per service: this month at today's pace against the whole of last month.
- `by_service` is most expensive first; each day's `services` follow the same order and add up to
  its `total_usd`.
- **Errors:** `422 validation_failed` (month or environment); `403 forbidden_role` without Revenue:
  view (the viewer preset has no money).

**Tables:** `app_settings` (`aws_budget`); with AWS, `aws_cost_daily`.

### B12 · Plans & passes (Plans: view to list, change for the rest)

**Built for time passes (ADR-0030); two markets (ADR-0047).**
- **The plan:** `market` is `india` or `overseas` and is fixed when the plan is created; `currency`
  follows it, `INR` or `USD`. The free plan applies to both markets.
- **India plans** are priced in rupees with GST included.
- **Overseas plans** are priced in US dollars with no GST (export of services; their versions carry
  `gst_rate_bp` 0). Check with the CA before overseas sales start.
- **Codes** are unique across both markets, e.g. `day` and `day_intl`.

A version has `name`, `price_minor` (the currency's smallest unit: paise or cents, ≥ 100 for a
pass), `duration_hours` (1–8,784; null only for the free plan), `message_limit` (over the pass; on the free
plan in total), `daily_limit` (per local day), `reply_model_ref` (one of `GET /models`; otherwise `validation_failed`, `unknown_model`; ADR-0052), `benefits` (≤ 6, each
≤ 60 characters); `limit_period` is set by the server (`pass`, or `lifetime` for free). `GET /plans` also
returns `passes_sold` and `passes_live` per plan (no user details). Monthly AutoPay's fields and
subscriber screens were dropped with its table (migration 0048).

#### `GET /plans?market`
Response `200`:
```json
{ "items": [ { "id": "0192…", "code": "day", "market": "india", "currency": "INR",
               "status": "active", "visible_in_app": true,
               "app_store_product_id": "com.futentia.shree.pass.day",
               "google_play_product_id": "pass_day",
               "passes_sold": 214, "passes_live": 9,
               "current_version": { "id": "0192…", "version": 1, "name": "1 day", "price_minor": 8000,
                                    "duration_hours": 24, "message_limit": 400, "limit_period": "pass",
                                    "daily_limit": null, "reply_model_ref": "google:gemini-3.5-flash-lite",
                                    "benefits": ["Chat with Shree for 24 hours"], "created_at": "…" } } ] }
```
The free plan is a row too (`code: "free"`, `price_minor: 0`, `duration_hours: null`, `message_limit: 7`,
`limit_period: "lifetime"`).

#### `POST /plans` · **reason**
Request:
```json
{ "code": "weekend", "market": "india", "visible_in_app": true, "reason": "Weekend offer",
  "version": { "name": "Weekend pass", "price_minor": 14900, "duration_hours": 48,
               "message_limit": 600, "daily_limit": 400, "reply_model_ref": "google:gemini-3.5-flash-lite",
               "benefits": ["Chat with Shree all weekend"] } }
```
Rules: `code` `^[a-z][a-z0-9_]{1,19}$`, unique; `name` 1–40; a paid plan is a pass: `duration_hours`
1–8,784 and `price_minor` ≥ 100; `market` defaults to `india`; model from `/models`; `message_limit` and `daily_limit` null (no cap)
or 1–100,000; ≤ 6 benefits, each ≤ 60 characters. Response `201`: the plan with `status: "draft"`.

#### `PATCH /plans/{plan_id}` · **reason**
Request: `{ "status": "active", "reason": "…" }` (publish a draft) or `{ "visible_in_app": false, "reason": "…" }`.
Response `200`: the plan.

#### `POST /plans/{plan_id}/versions` (price or limit change) · **reason**
Request:
```json
{ "version": { "name": "1 day", "price_minor": 9900, "duration_hours": 24, "message_limit": 400,
               "daily_limit": null, "reply_model_ref": "google:gemini-3.5-flash-lite",
               "benefits": ["Chat with Shree for 24 hours"] },
  "reason": "Price review" }
```
Passes already sold keep the version they were bought with; new orders get the new one. For the free plan
this is how the 7-message limit is changed (`duration_hours` null, `price_minor` 0). Response `201`: the
plan with the new `current_version`.
**The stores keep their own price** (ADR-0050): a new `price_minor` changes our checkout and our
reports, never App Store Connect or Play Console, whose prices the app shows and store buyers pay. When
the price changes on a plan with a store product (`app_store_product_id` / `google_play_product_id`),
the answer's `message` says so, naming those stores: "Saved as a new version. … The price changed:
change it in Play Console too, or store buyers keep paying the old price while reports show the new
one." **Show the message to the admin** (founder, 2026-12-03); without a price change or a store
product it is the usual sentence.

#### `PUT /plans/{plan_id}/store-products` · **reason**
The pass's product in each store (ADR-0050), exactly as created in App Store Connect and Play
Console. Both every time; null = not sold in that store (the app doesn't show it there).
```json
{ "app_store_product_id": "com.futentia.shree.pass.day", "google_play_product_id": "pass_day",
  "reason": "Products created in both stores" }
```
Rules: App Store `^[A-Za-z0-9._]{1,100}$`; Google Play lowercase `^[a-z0-9][a-z0-9._]{0,99}$`; a
product belongs to one plan only (`422`, `rule: taken`); not for the free plan or a retired one
(`404`). Prices are set in each store. Response `200` ("Store products saved…"): the plan.
**Audit:** `plan.store_products`, before → after.

#### `POST /plans/{plan_id}/retire` · **reason**
Request: `{ "reason": "…" }` · Response `200`: the plan with `status: "retired"` — not sold anymore;
passes already sold keep running. Plans are never deleted.

#### Not built yet (PRD B12): the Passes tab and pass actions
A list of passes sold (filters: plan, status, paid with) and, per user, actions with a reason:
extend a pass by N hours, give a complimentary pass (`POST /users/{user_id}/complimentary`, B6), end
the live pass, refund part of a payment, and a GST receipt PDF. Built today instead: each user's
payments with a full refund (`GET /users/{user_id}/orders`, `POST /orders/{order_id}/refund`, B6).

**Tables:** `plans`, `plan_versions`, `orders`, `passes`, `admin_audit_log`.

### B13 · Report downloads

**Built as instant CSV downloads (ADR-0042, migration 0027).** Replaces the queued exports with S3 links.

#### `GET /exports` — Downloads: view
Response `200` (`message`: "Reports loaded."): the reports this role may download.
```json
{ "items": [ { "report_type": "signups", "title": "Signups and activity per day" } ], "per_hour": 20,
  "used_this_hour": 3, "data_through": "2026-12-03" }
```
`used_this_hour`: this admin's downloads in the last hour (the limit is `per_hour`). `data_through`:
the newest day a report can cover, today in India time: reports are made on the spot from live data.

#### `GET /exports/{report_type}?from=2026-11-01&to=2026-11-21&market` — Downloads: view and the report's screen · audited
`from` / `to`: India dates, last 30 days by default, at most 366 days. Response `200`:
- **The file:** a CSV (`text/csv`, UTF-8 with BOM so Excel shows ₹ and Hindi), with
  `Content-Disposition: attachment; filename="shree-<type>-<market or all>-<from>-<to>.csv"`. With `market`, every row is
  that market's (users, their activity and AI cost; payments for its plans); `users` and `payments`
  have a `market` column. The audit entry records the market. It is not JSON.
- **Errors** are the usual envelope:
  - `403 forbidden_role`, `404 not_found` (unknown report);
  - `422 validation_failed` with a clear message (start after end, end in the future, over 366
    days);
  - `429 rate_limited`: 20 downloads an hour per admin, `Retry-After: 3600`.

| `report_type` | One row per | Also needs (view) |
|---|---|---|
| `signups` | day: signups, active users, messages sent, AI cost | Dashboard |
| `users` | user who signed up in the range: ID, masked email, dates, group, plan, messages, tokens, cost | Users |
| `retention` | signup week: users, day 1 / 7 / 30 share | Dashboard |
| `quality` | day: completed, failed, cut replies, first-word p50 / p95 | AI usage |
| `ai_cost` | day × purpose × model: calls, tokens, cost | AI usage |
| `payments` | paid order: market, plan, currency, amount, GST, fee (real or estimated), net (each in the order's currency: paise or cents), Razorpay payment ID, user ID | Revenue |
| `profit_loss` | month: currency, passes, gross, GST, fees, net, AI cost (USD and in the currency), other costs, profit, rate. With a market, that market in its currency without shared costs; without one, rupees with the dollars converted | Revenue |
| `reported_messages` | report: reason, status, model, assignee, who closed it (no text, no reporter); a developer gets only their own tickets | Reported messages |
| `data_requests` | DPDP request: kind, channel, status, dates, who handled it | owners only |
| `consents` | consent accepted: user ID, kind, version | owners only |
| `audit_log` | admin action: who, what, target, before → after, reason, IP | Audit log |

- **No report contains** message or memory text, a reported message's text, or a full email.
- **Formulas:** text cells a spreadsheet would run (`=`, `+`, `-`, `@`) start with `'`.
- **Matches the screens:** each file uses the screens' own queries (profit and loss = the revenue
  screen's months).
- **Audit:** every download is audited (`export.download`: report, range, rows).
- **Not yet:** AWS cost comes with B11.

**Tables:** the screens' tables, `data_requests` (DPDP report), `consents`, `admin_audit_log`.

### DPDP requests (owner)

#### `GET /data-requests?status&kind&cursor`
Response `200`:
```json
{ "items": [ { "id": "0192…", "kind": "access", "channel": "email", "status": "open",
               "user_id": "0192…", "requested_at": "…", "completed_at": null, "handled_by": null } ] }
```

#### `POST /data-requests` (record a request that came by email)
Request:
```json
{ "kind": "access", "channel": "email", "user_email": "monik@gmail.com" }
```
`kind`: `deletion` \| `access` \| `correction` \| `grievance`. The user is looked up by exact email (the
response shows only the ID). Response `201`: the request.

#### `PATCH /data-requests/{id}`
Request: `{ "status": "completed" }` (`open` \| `in_progress` \| `completed` \| `rejected`).
Response `200`: the request. **Tables:** `data_requests`, `users`, `admin_audit_log`.

---

## 3. Limits
Login 10/min per IP · everything else 300/min per admin (not enforced yet) · downloads 20/hour
per admin.

## 4. Coverage — admin tables
`admin_users` (B1, B9) · `admin_sessions` (B1) · `admin_audit_log` (every change, B10; also the record of
downloads, B13) · `other_costs`, `fx_rates` (B4) · `aws_cost_daily` (B4, B11: with AWS). `report_exports`
is not built (ADR-0042). Read-only use of app tables:
`users` (no email or keys), `admin_user_emails` (masked), `consents`, `devices` (no phone code),
`refresh_tokens` (no hash), `passes`, `orders`, `plans`, `plan_versions`, `payments`, `refunds`, `llm_usage`,
`chat_turns`, `message_reports` (the reported text only through the reports key, B7), `data_requests`, `app_settings`, `message_activity` view.
Changes to users only through `admin_set_user_status`, `admin_end_sessions`, `admin_request_deletion`.
Never: `messages`, `memory_facts`, `memory_jobs`, `conversation_state`, `auth_identities`, `email_codes`.
