# components

UI used by more than one feature. A component that belongs to one feature lives in that feature instead.

## ui/

| Component | Use |
| --- | --- |
| `Card`, `StatCard`, `Badge`, `Button`, `Loader`, `EmptyState` | Basic building blocks |
| `Input` (exports `Input`, `Textarea`, `Select`) | Labelled form fields |
| `Table` | Sortable, optionally searchable and paged table. `columns: [{ key, label, sortable?, render?(row) }]` |
| `ExportFooter` | Row count and "Export CSV" under a table |
| `FilterBar` (+ `Chip`) | Market and date filters shared by Dashboard, AI usage, AWS cost and Revenue |
| `Modal`, `ConfirmDialog` | Dialogs. `ConfirmDialog` is a yes / cancel question |
| `ReasonDialog` | Asks for a reason before an action on a user or pass (used by users and plans) |
| `RowMenu` | The "…" actions menu of a table row |
| `QueryBoundary` | Shows loading, error (with retry) or empty for a react-query result, otherwise renders `children(data)`. Every page uses it |
| `ErrorState` | The error box with a Retry button |

## charts/

`mini.jsx`: small shared charts (`MiniBars`, `Segments`, ...). Dashboard-only chart pieces are in `features/dashboard/components`.

## layout/

`DashboardLayout` (sidebar + header + the page, filling the window; only the page scrolls), `Sidebar` (built from `config/navigation.js`, only items the user may open) and `Topbar` (breadcrumb, settings link, user menu with Profile, Change password and Log out).
