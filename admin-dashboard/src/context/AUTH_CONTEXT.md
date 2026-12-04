# context

`AuthContext.jsx` holds who is signed in. Use it with `const { user, isAuthenticated, loading, logout, ... } = useAuth()`.

- **State:** only `user`. When the app opens it asks the server (`GET /account/profile`); `loading` is true until it answers.
  The session itself is the server's HttpOnly cookie, so nothing about it is kept in `localStorage`.
- **Sign-in:** `startSignIn(email, password)` -> `{ loginToken, maskedEmail, testCode }`, then `finishSignIn(loginToken, code)` with the
  emailed code, and `sendNewCode(loginToken)`.
- **`updateUser(patch)`:** change the signed-in person (their name, or `mustChangePassword` after choosing a password) without signing in again.
- **`logout(why)`:** signs out on the server and clears every cached query, so nothing stays on screen for the next person. After
  **30 idle minutes** the user is signed out and the login page says so. (Dev override: `localStorage['shree-idle-ms']`.)
- **Server events** (from `lib/api.js`): a `session_expired` answer signs the user out; `password_change_required` sends them to
  "Choose your password".
- The data calls come from `features/auth/api.js`.

Permission checks use the `user` from here with the helpers in `lib/permissions.js`.

`FiltersContext.jsx` holds the market and dates chosen in the filter bar: `const { market, setMarket, range, setRange, custom,
setCustom, applied, setApplied, params } = useFilters()`. One choice for the whole signed-in session: the layout mounts
`FiltersProvider`, so the choice stays while you move between screens and through a reload (kept in `sessionStorage`), and
is forgotten on sign-out. Dashboard, AI usage and Downloads share the dates; every screen with the market switch shares the
market. `params` goes straight to an API call.
