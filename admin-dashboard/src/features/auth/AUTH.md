# auth

Sign-in, account setup and "your account" (profile, password). It is the only feature without the sidebar: `/login` is outside the dashboard layout.

- **Route:** `/login` (also opened from an invite or reset link as `/login?token=...`)
- **Who can use it:** everyone
- **Permission screen:** none

## How sign-in works

1. **Email and password** (`SignInStep`) → `signIn`. After 5 wrong tries the account locks for 15 minutes.
2. **6-digit code** (`CodeStep`) → `confirmCode`. The code is emailed and lasts 5 minutes; `resendCode` sends a new one. On the mock server the code is shown on screen.
3. The session `{ token, user }` is saved in `localStorage.auth` by `context/AuthContext.jsx`, which also signs you out after 30 idle minutes.
4. **Invite / reset link** (`SetupStep`) → `setupAccount`: a new person (or someone whose password was reset) chooses a name and password (12+ characters).

## Folder

| Path | What it is |
| --- | --- |
| `pages/LoginPage.jsx` | Chooses which step to show |
| `components/` | `LoginShell` and `AuthCard` (layout), `SignInStep`, `CodeStep`, `SetupStep`, `PasswordInput`, and the two dialogs opened from the user menu: `ProfileDialog`, `ChangePasswordDialog` |
| `hooks/` | `useLoginFlow` (the steps), `useSetupAccount`, `useChangePassword`, `useUpdateProfile` |
| `api.js` | `signIn`, `resendCode`, `confirmCode`, `setupAccount`, `changePassword`, `updateProfile` |
| `mock.js` | Mock versions with lock-out, code expiry and invite tokens |
| `index.js` | Exposes `LoginPage`, `ProfileDialog`, `ChangePasswordDialog` |

## Backend calls

`POST /auth/login`, `POST /auth/code`, `POST /auth/code/resend`, `POST /auth/setup`, `PUT /auth/password`, `PUT /auth/profile`

## Good to know

- The profile dialog changes the name only; the email is the sign-in and is read only.
- Every sign-in, failed sign-in, password change and name change is written to the audit log.
- `DashboardLayout` imports the two dialogs from this feature's `index.js`.
