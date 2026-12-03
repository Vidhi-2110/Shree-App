# plans

Two tabs: the **plans** people can buy, and every **pass** that has been bought or given.

- **Route:** `/plans`
- **Who can use it:** `view` on the `plans` screen; `change` to create or edit plans and act on passes
- **Permission screen:** `plans`

## Plans

Create a draft (code and market are fixed once made), publish it, show or hide it in the app, retire it. Changing price or limits makes a
**new version**; people who already bought keep what they bought. Store product IDs (App Store / Google Play) are set separately, and a
new price needs the store prices changed too (the server's message says so). Every change needs a reason. Plans are never deleted;
the free plan is in both markets, is never sold in a store, and cannot be published or retired.

The reply model is chosen from the models we run (`GET /models`: the ones engineers marked for plans in the server's
`models.yaml`, ADR-0052). Anyone who sees Plans can read the list; the server refuses any other model. A new model reaches the
list only when an engineer adds it on the server.

## Passes

A filterable list (plan, state, paid or given, market) with masked buyer emails and **Load more** (cursor paging). A row opens the
users feature's `BuyerPanel` beside the list: the buyer's live pass, payments with Refund, and the pass actions, the same pieces and
rules as the user's own page.

## Folder

| Path | What it is |
| --- | --- |
| `pages/PlansPage.jsx` | Tabs, which form is open, and the buyer panel |
| `components/` | `PlansHeader`, `PlansTable` (with the reason prompt for publish / show / hide / retire), `PlanForm`, `StoresForm`, `PassFilters`, `PassesTable`, `planFormat.js` |
| `hooks/` | `usePlans`, `useModels`, `usePlanMutations`, `usePasses` (paged) |
| `api.js` / `mock.js` | `getPlans`, `getModels`, `createPlan`, `changePlan`, `setPlanStores`, `planAction`, `getPasses`. Changes answer `{ plan, message }` |

## Backend calls

`GET /plans?market=`, `POST /plans`, `POST /plans/:id/versions`, `PUT /plans/:id/store-products`, `PATCH /plans/:id` (publish, show, hide),
`POST /plans/:id/retire`, `GET /models`, `GET /passes?plan=&state=&source=&market=&cursor=`. The buyer panel uses the users feature's calls.

## Good to know

- Prices travel in minor units (paise or cents); `api.js` converts them.
- In the mock, passes are built in `lib/mock/passes.js` from the shared users, so they match the Users page and Revenue.
- Every plan change and pass action is written to the audit log by the server.
