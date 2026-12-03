# settings

App-wide switches and texts. A change reaches the app **at once**.

- **Route:** `/settings`
- **Who can use it:** `view` on the `settings` screen (read only); `change` to save
- **Permission screen:** `settings`

## How it works

Every setting is a **card** that saves on its own (`components/SettingCard.jsx`). A card is dirty when its draft differs from the saved value; saving needs a **reason** of 5–500 characters, which goes to the audit log together with a before → after diff. Each card shows who changed it last and when.
Validation sentences come from the server (the mock's `checks` in `mock.js`) and are shown on the card; the form has `noValidate` so the browser does not hide them.

## Cards

| Section | Cards |
| --- | --- |
| The app (`AppSection`) | App version per platform, App features (report a message, voice input), Maintenance, Share text, Support email |
| Shree (`ShreeSection`) | Name, label, bio, hometown and two pictures (`PictureUpload` checks type, square shape, minimum size, 2 MB) |
| Chat and limits (`ChatSection`) | Messages per minute, Reply wait, Longest reply wait |
| Money (`MoneySection`) | AWS budget (shared with the AWS Cost page), Payments (Razorpay on Android) |
| Terms and Privacy (`TermsCard`) | Edit, preview and **publish a new version**; published versions are never changed; optional "What's changed" email to every user, 1,500 a day (`TermsEmailProgress`) |

## Folder

`pages/SettingsPage.jsx`, `components/` (above plus `SettingFields.jsx` with `Toggle`, `Hint`, `Section`), `hooks/useSettings.js`, `hooks/useSettingsMutations.js`, `api.js`, `mock.js`.

## Backend calls

`GET /settings`, `PUT /settings/:key` (`{ value, reason }`), `POST /settings/terms`

## Good to know

- To add a setting: add a card in a section, add a checker in `mock.js` (and the same rules on the real backend).
- Saving the AWS budget also refreshes the AWS Cost page.
