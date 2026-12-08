# revenue

Sales, fees, taxes, costs and profit, by month, store and plan, in rupees.

- **Route:** `/revenue`
- **Who can use it:** `view` on the `revenue` screen; `change` is needed to add or delete a cost and to set a dollar rate
- **Permission screen:** `revenue`

## What it shows

Filters (market and month), alerts (a missing dollar rate, or sales through Google's choice screen not yet reported to Google), tiles, sales to profit, monthly trend, by store, by plan, other costs (add / delete) and the dollar rates per month.

## Folder

| Path | What it is |
| --- | --- |
| `pages/RevenuePage.jsx` | Filters, query, layout |
| `components/` | `RevenueFilters`, `RevenueAlerts`, `RevenueTiles`, `SalesToProfitCard`, `MonthlyTrendCard`, `ByStoreCard`, `ByPlanCard`, `OtherCostsCard`, `DollarRatesCard`, `revenueFormat.js` |
| `hooks/` | `useRevenue`, `useRevenueMutations` (add cost, delete cost, set rate) |
| `api.js` / `mock.js` | `getRevenue`, `addCost`, `deleteCost`, `setRate` |

## Backend calls

`GET /revenue?market=&month=`, `GET /other-costs`, `GET /fx-rates`, `POST /other-costs`, `DELETE /other-costs/:id`, `PUT /fx-rates/:month`

## Good to know

- The server does the calculation; `api.js` turns its answer (amounts in paise and cents) into the cards' shape. The mock's version is `lib/mock/revenue.js` (`buildRevenue`).
- Payments come from the shared mock database, so refunds on the Users page change the numbers here.
- Adding or deleting a cost and setting a rate are written to the audit log (no reason is asked for these).
