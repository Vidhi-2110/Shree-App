# context

`AuthContext.jsx` holds who is signed in. Use it with `const { user, isAuthenticated, logout, ... } = useAuth()`.

- **State:** `{ token, user }`, saved in `localStorage.auth` so a refresh keeps you signed in.
- **Sign-in:** `startSignIn(email, password)` → `finishSignIn(email, code)` (two steps, the second needs the emailed code) and `sendNewCode(email)`.
- **`updateUser(patch)`:** change the signed-in person (for example their name) without signing in again.
- **`logout(why)`:** clears the session. After **30 idle minutes** the user is signed out and the login page says so. (Dev override: `localStorage['shree-idle-ms']`.)
- The data calls come from `features/auth/api.js`.

Permission checks use the `user` from here with the helpers in `lib/permissions.js`.
