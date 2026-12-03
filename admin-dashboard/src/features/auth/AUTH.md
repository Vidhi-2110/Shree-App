# auth

Sign-in, choosing your password, and "your account" (profile, password). It is the only feature without the sidebar: `/login` is outside the dashboard layout.

- **Route:** `/login`
- **Who can use it:** everyone
- **Permission screen:** none

## How sign-in works

1. **Email and password** (`SignInStep`) → `signIn`. Five wrong tries lock the account for 15 minutes. Only invited people have an account.
2. **6-digit code** (`CodeStep`) → `confirmCode`. The code is emailed, lasts 5 minutes and works once; `resendCode` sends a new one.
   A test server without email returns the code (`testCode`) and the screen shows it; a real server never does.
3. The server sets the HttpOnly session cookie and answers with the person and a CSRF token (kept in memory by `lib/api.js`).
   `context/AuthContext.jsx` keeps the person and signs them out after 30 idle minutes.
4. **Temporary password:** an invite or a reset emails one (valid 48 hours; if the email can't be sent, the owner is shown it once instead). It signs in the same way,
   then `mustChangePassword` is true and `ChoosePasswordStep` asks for your own password (12+ characters, not a common one) before anything else works.

## Folder

| Path | What it is |
| --- | --- |
| `pages/LoginPage.jsx` | Chooses which step to show |
| `components/` | `LoginShell` and `AuthCard` (layout), `SignInStep`, `CodeStep`, `ChoosePasswordStep`, `PasswordInput`, and the two dialogs opened from the user menu: `ProfileDialog`, `ChangePasswordDialog` |
| `hooks/` | `useLoginFlow` (the steps), `useChangePassword`, `useUpdateProfile` |
| `api.js` | `signIn`, `resendCode`, `confirmCode`, `getProfile`, `signOut`, `changePassword`, `updateProfile`, and `toUser` (the server's admin as the screens use it) |
| `mock.js` | Mock versions with lock-out, code expiry and temporary passwords |
| `index.js` | Exposes `LoginPage`, `ProfileDialog`, `ChangePasswordDialog` |

## Backend calls

`POST /auth/login`, `POST /auth/resend-otp`, `POST /auth/verify-otp`, `POST /auth/logout`, `GET /account/profile`, `PATCH /account/profile`, `POST /account/change-password`

## Good to know

- The profile dialog changes the name only; the email is the sign-in and is read only.
- Changing your password signs out your other sessions.
- Every sign-in, failed sign-in, password change and name change is written to the audit log by the server.
- `DashboardLayout` imports the two dialogs from this feature's `index.js`.
