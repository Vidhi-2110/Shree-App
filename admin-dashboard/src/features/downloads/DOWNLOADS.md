# downloads

CSV reports for a market and a date range.

- **Route:** `/downloads`
- **Who can use it:** `view` on the `downloads` screen. Each report has its own access rule.
- **Permission screen:** `downloads`

## Rules

- No chat text and no full emails in any file.
- **20 downloads an hour** per person. Every download is written to the audit log by the server.
- The server lists only the reports you may get: some for everyone, payments and profit with `revenue`, reported messages with `reports`,
  and deletions, consents and the audit log for owners only. A developer's reported-messages file only contains their own tickets.

## Folder

| Path | What it is |
| --- | --- |
| `pages/DownloadsPage.jsx` | The shared filter bar (`FilterBar`: the same market and dates as Dashboard and AI usage; a quick range ends on the newest day with data), notice, and the list of reports you may download |
| `components/` | `DownloadNotice`, `ReportsList` |
| `hooks/useDownloads.js` | `useDownloadInfo`, `useDownload` |
| `api.js` | `getDownloadInfo` (the reports you may get, newest day with data, downloads used, limit), `downloadReport` (saves the file under the server's file name) |
| `mock.js` / `reports.js` | Mock only: the report list with the same access rules, and `reports.js` builds each report's rows (`BUILDERS`) in the browser |

## Backend calls

`GET /exports`, `GET /exports/:report_type?market=&from=&to=` (returns the CSV, checks access and the limit, writes the audit entry)

## Good to know

- A new report is added on the server; it then appears in the list by itself. For mock mode, add it to `REPORTS` in `mock.js` and a builder in `reports.js`.
