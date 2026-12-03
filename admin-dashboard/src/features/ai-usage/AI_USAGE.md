# ai-usage

How much the AI is used and what it costs: tokens, cost, reply quality and the heaviest users.

- **Route:** `/ai-usage`
- **Who can use it:** anyone with `view` on the `ai_usage` screen
- **Permission screen:** `ai_usage`

## What it shows

Usage tiles, "since launch" totals, tokens per day, quality signals, cost by purpose and the heaviest users.
`PeakHoursCard` and `ModelUsageCard` exist but are hidden on purpose; the page has a commented block showing how to switch them back on.

## Folder

| Path | What it is |
| --- | --- |
| `pages/AiUsagePage.jsx` | Filters (market + dates), query, card layout |
| `components/` | `UsageTiles`, `SinceLaunchCard`, `TokensPerDayCard`, `QualitySignalsCard`, `CostByPurposeCard`, `HeaviestUsersCard`, `PeakHoursCard`, `ModelUsageCard` |
| `hooks/useAiUsage.js` | The react-query hook |
| `api.js` / `mock.js` | `getAIUsage(filters)`, turning the two answers into the cards' shape |

## Backend call

`GET /ai-usage?market=&from=&to=`, `GET /ai-usage/heaviest`

## Good to know

- Heaviest users are shown with masked emails and link to the user's page.
- Cost numbers are in US dollars; rupee conversion happens on the Revenue page using the monthly dollar rate.
