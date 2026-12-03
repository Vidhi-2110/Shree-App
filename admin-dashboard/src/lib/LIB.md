# lib

Helpers with no UI of their own.

| File | What it does |
| --- | --- |
| `api.js` | The axios instance (adds the bearer token) and `call(mockFn, realFn)`, which every feature's `api.js` goes through. `USE_MOCK` is true unless `VITE_USE_MOCK=false` |
| `permissions.js` | `levelOf(user, screen)`, `canChange`, `canAccess(user, navItem)`, `isOwner`, `canAssign` |
| `useFilters.js` | The market + date filter state used by several pages |
| `format.js` | `inr`, `num`, `compact`, `dateTime`, `dateOnly` (Indian formats) |
| `chart.js` | Chart helpers such as `dayLabel` |
| `file.js` | `toCsv`, `saveFile`, `omit` for CSV exports |
| `markdown.js` | A small markdown-to-HTML converter for the Terms and Privacy preview |
| `mock/` | The mock database, see [mock/MOCK_DATA.md](mock/MOCK_DATA.md) |
