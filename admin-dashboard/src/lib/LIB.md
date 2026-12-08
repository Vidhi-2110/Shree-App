# lib

Helpers with no UI of their own.

| File | What it does |
| --- | --- |
| `api.js` | The axios instance (sends the session cookie, adds `X-CSRF-Token` to changes) and `call(mockFn, realFn, adapt)`, which every feature's `api.js` goes through: it unpacks the server's `{ status, message, data }` and passes `data` and `message` to `adapt`. Errors become an `ApiError` with the server's `code`, `message` and field errors; `session_expired` and `password_change_required` are announced to `AuthContext` (`onSessionEvent`). `query(values)` drops empty parameters. `USE_MOCK` is true only when `VITE_USE_MOCK=true` |
| `adapt.js` | Turning server values into screen values: `money(minor, currency)`, `usd`, `percent`, `count`, `words(code)`, the India-time date helpers, `rangeDays(range, last)` (a quick range ending on `last`; This month starts on the 1st), `rangeParams` (a date filter to `from`/`to`, ending today) and `marketParam` |
| `permissions.js` | `levelOf(user, screen)`, `canChange`, `canAccess(user, navItem)`, `isOwner`, `canAssign` |
| `format.js` | `inr`, `num`, `compact`, `dateTime`, `dateOnly` (Indian formats) |
| `chart.js` | Chart helpers: `dayLabel`; the theme's chart colours `GRID`, `AXIS`, `LEGEND`; `metric(name, light)` and `tone(name, light)`, a colour that is the metric's (or category's) dark-mode data colour and the given pastel in light mode |
| `theme.js` | Light / dark mode: `useDarkMode()` returns `[dark, setDark]`. The choice is the `dark` class on `<html>`, kept in localStorage (`shree-theme`) and applied by `index.html` before the first paint. All colours are theme variables in `index.css`: the dark palette is defined once there (`--color-night-*`, `--color-data-*`), and `.dark` switches the existing scales to it, so components need no dark hex values |
| `file.js` | `toCsv` and `saveFile` for the downloaded reports |
| `markdown.js` | A small markdown-to-HTML converter for the Terms and Privacy preview |
| `mock/` | The mock database, see [mock/MOCK_DATA.md](mock/MOCK_DATA.md) |
