# app

The thin top of the application. Nothing here is specific to one feature.

| File | What it does |
| --- | --- |
| `providers.jsx` | Wraps the app in React strict mode, the react-query client, the router and `AuthProvider` |
| `App.jsx` | Renders the router |
| `router.jsx` | The route table. `/login` stands alone; every other page is inside `ProtectedRoute` (signed in?) and `DashboardLayout`, and each page is wrapped in `RoleGuard` (may this role open it?). Routes are generated from `config/navigation.js`, so there is no list to keep in sync |

Entry point: `src/main.jsx` renders `<Providers><App /></Providers>`.
