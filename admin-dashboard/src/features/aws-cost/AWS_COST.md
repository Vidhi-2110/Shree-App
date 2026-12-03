# aws-cost

What AWS costs per day and per service, for production and staging, against a monthly budget.

- **Route:** `/aws-cost`
- **Who can use it:** anyone with `view` on the `revenue` screen (AWS cost follows Revenue & profit)
- **Permission screen:** `revenue`

## What it shows

Tiles, cost per day (with a hover card), cost by service, notices (for example when AWS is not connected yet, or the forecast passes the alert level) and the budget card.

## Folder

| Path | What it is |
| --- | --- |
| `pages/AwsCostPage.jsx` | Filters, query, layout |
| `components/` | `AwsFilters`, `AwsNotices`, `AwsTiles`, `CostPerDayCard`, `CostByServiceCard`, `BudgetCard`, `awsFormat.js` |
| `hooks/` | `useAwsCost`, `useUpdateAwsBudget` |
| `api.js` / `mock.js` | `getAWSCost(filters)`, `updateAWSBudget(env, data)` |

Changing the budget needs **Settings: change**, because the budget is the `aws_budget` setting.

## Backend calls

`GET /aws-cost?environment=&month=`, and for the budget `GET /settings` then `PATCH /settings/aws_budget` (`{ value, reason }`)

## Good to know

- The budget is the same value as the "AWS budget" card in Settings; changing one changes the other.
- AWS only counts in Revenue's profit once AWS is connected.
