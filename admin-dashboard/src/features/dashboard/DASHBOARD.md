# dashboard

The home page: the health of the product at a glance for a market and a date range.

- **Route:** `/`
- **Who can use it:** anyone with `view` on the `dashboard` screen
- **Permission screen:** `dashboard`

## What it shows

Overview (users, messages, sign-ups) and gender split, four gradient stat cards (AI cost today, passes running, AI cost per active user, profit this month),
four small daily charts, users by last message (a click opens Users filtered to that group), reply-language and market splits, and retention by sign-up week.

The filter bar at the top (market + dates; All · 30 days to start) is shared with the other screens through `useFilters()`
(`context/FiltersContext.jsx`): your choice stays when you open another screen and come back, until you sign out.

## Folder

| Path | What it is |
| --- | --- |
| `pages/DashboardPage.jsx` | Reads the filters, runs the query, lays out the cards |
| `components/` | `OverviewCard`, `GenderCard`, `StatCards` (uses `GradientStat`), `TrendCharts`, `UsersByLastMessage`, `SplitsCard`, `RetentionCard`, `palette.js` (colours) |
| `hooks/useDashboard.js` | The react-query hook, keeps old data on screen while filters change; asks for revenue only for people who may see it |
| `api.js` / `mock.js` | `getDashboard(filters, withRevenue)`, turning the server's answer into the cards' shape |

## Backend call

`GET /dashboard?market=&from=&to=`, and `GET /revenue?market=&month=` (this month) for the profit card

## Good to know

- The "Profit this month" card only appears for people who can see Revenue, and only they ask the server for it.
- The mock builds all numbers from `lib/mock/data/dashboard.json` plus the shared database, so a refund on a user changes the profit here.
