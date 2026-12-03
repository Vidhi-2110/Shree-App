# plans

Two tabs: the **plans** people can buy, and every **pass** that has been bought or given.

- **Route:** `/plans`
- **Who can use it:** `view` on the `plans` screen; `change` to create or edit plans and act on passes
- **Permission screen:** `plans`

## Plans

Create a draft, publish it, show or hide it in the app, retire it. Changing price or limits makes a **new version**; people who already bought keep what they bought. Store product IDs (App Store / Google Play) are set separately.
Plans are never deleted.

## Passes

A filterable list (plan, status, paid or given, market) with masked buyer emails. A row opens the buyer panel, where you can extend, give, end or refund (same dialog and rules as the Users page).

## Folder

| Path | What it is |
| --- | --- |
| `pages/PlansPage.jsx` | Tabs and which dialog is open |
| `components/` | `PlansHeader`, `PlansTable`, `PlanForm`, `StoresForm`, `PassFilters`, `PassesTable`, `BuyerPanel`, `PassActionDialog`, `planFormat.js` |
| `hooks/` | `usePlans`, `usePlanMutations`, `usePasses`, `usePassBuyer`, `usePassAction` |
| `api.js` / `mock.js` | `getPlans`, `createPlan`, `changePlan`, `setPlanStores`, `planAction`, `getPasses`, `getPassBuyer`, `passAction` |

## Backend calls

`GET/POST /plans`, `POST /plans/:id/versions`, `PUT /plans/:id/stores`, `POST /plans/:id/{publish|show|hide|retire}`, `GET /passes`, `GET /users/:id`, `POST /users/:id/actions`

## Good to know

- Passes are built in `lib/mock/passes.js` from the shared users, so they always match the Users page and Revenue.
- Every plan change and pass action is written to the audit log.
