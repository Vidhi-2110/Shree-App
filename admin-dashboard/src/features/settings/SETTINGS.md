# settings

App-wide switches and texts. A change reaches the app **at once**.

- **Route:** `/settings`
- **Who can use it:** `view` on the `settings` screen (read only); `change` to save
- **Permission screen:** `settings`

## How it works

Every setting is a **card** that saves on its own (`components/SettingCard.jsx`). A card is dirty when its draft differs from the saved value; saving needs a **reason** of 5–500 characters, which goes to the audit log together with a before → after diff. Each card shows who changed it last and when.
Each card's title and description come from the server. Validation sentences come from the server too (the mock's `checks` in `mock.js` mirror them) and are shown on the card; the form has `noValidate` so the browser does not hide them.

## Cards

| Section | Cards |
| --- | --- |
| The app (`AppSection`) | `app_version` (per platform), `features`, `maintenance`, `share`, `support_email` |
| Shree (`ShreeSection`) | `companion`: name, label, bio, hometown and two pictures (`PictureUpload` checks type, square shape, minimum size and 2 MB, then uploads to the server) |
| Chat and limits (`ChatSection`) | `messages_per_minute`, `reply_wait_ms`, `reply_wait_cap_ms` |
| Money (`MoneySection`) | `aws_budget` (shared with the AWS Cost page), `payments` (Razorpay on Android) |
| Terms and Privacy (`TermsCard`) | Edit, preview and **publish a new version** (owners only); published versions are never changed; a "What's changed" email to every user (on by default), 1,500 a day (`TermsEmailProgress`) |

## Folder

`pages/SettingsPage.jsx`, `components/` (above plus `SettingFields.jsx` with `Toggle`, `Hint`, `Section`, and `TermsPreviewDialog`, `TermsPublishDialog`), `hooks/useSettings.js`, `hooks/useSettingsMutations.js` (`useSaveSetting`, `usePublishTerms`), `api.js`, `mock.js`.

## Backend calls

`GET /settings`, `PATCH /settings/:key` (`{ value, reason }`), `POST /settings/pictures`, `GET /legal`, `POST /legal` (owners only). A picture is shown from `GET /settings/pictures/:name`

## Good to know

- To add a setting: the server adds the key and its rules first; then add a card in a section and the matching checker in `mock.js`.
- Saving the AWS budget also refreshes the AWS Cost page.
