# components

UI used by more than one feature. A component that belongs to one feature lives in that feature instead.

## ui/

| Component | Use |
| --- | --- |
| `Card`, `StatCard`, `Button`, `Loader`, `EmptyState` | Basic building blocks |
| `Badge` | A coloured label. Give it the server's code (`status="ended_early"`) and it shows the words ("Ended early") in that code's colour, or pass the text as children |
| `Input` (exports `Input`, `Textarea`, `Select`) | Labelled form fields |
| `Table` | Sortable, optionally searchable and paged table. `columns: [{ key, label, sortable?, render?(row) }]` |
| `TableFooter` | The row count (or a note) under a table. Files come only from the Downloads page, which the server limits and audits |
| `FilterBar` (+ `Chip`) | The market switch and dates (Today, 7 days, 30 days, This month, or your own dates) on Dashboard, AI usage and Downloads, from `useFilters()` so the choice is shared; `through` caps the date boxes. `Chip` is the tab used by every filter |
| `Modal`, `ConfirmDialog` | Dialogs. `ConfirmDialog` is a yes / cancel question |
| `ReasonDialog` | Asks for a reason (5 or more characters, written to the audit log) before an action on a user or pass, plus the action's own fields: hours to extend, the plan for a complimentary pass, the new market, or DELETE typed |
| `RowMenu` | The "…" actions menu of a table row |
| `QueryBoundary` | Shows loading, error (with retry) or empty for a react-query result, otherwise renders `children(data)`. Every page uses it |
| `ErrorState` | The error box with a Retry button |

## charts/

`mini.jsx`: small shared charts (`MiniBars`, `Segments`, ...). Dashboard-only chart pieces are in `features/dashboard/components`.

## layout/

`DashboardLayout` (sidebar + header + the page, filling the window; only the page scrolls), `Sidebar` (built from `config/navigation.js`, only items the user may open) `Topbar` (page title, breadcrumb, light/dark toggle, settings link, user menu with Profile, Change password and Log out) and `Breadcrumb` (Home › page › detail…, built from the address and `config/navigation.js` by `useBreadcrumbs`; earlier steps are links).
